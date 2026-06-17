package handlers

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"time"

	"e-commerce/api/database"
	"e-commerce/api/mailer"
	"e-commerce/api/models"

	"github.com/gin-gonic/gin"
)

type CheckoutInput struct {
	AddressID  uint   `json:"address_id" binding:"required"`
	Note       string `json:"note"`
	ShippingFee *float64 `json:"shipping_fee"`
}

func Checkout(c *gin.Context) {
	user := c.MustGet("user").(*models.User)

	var input CheckoutInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": err.Error(), "data": nil})
		return
	}

	var address models.Address
	if err := database.DB.Where("id = ? AND user_id = ?", input.AddressID, user.ID).First(&address).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "ไม่พบที่อยู่", "data": nil})
		return
	}

	var cart models.Cart
	if err := database.DB.Where("user_id = ?", user.ID).Preload("Items.SKU").First(&cart).Error; err != nil || len(cart.Items) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "ตะกร้าว่าง", "data": nil})
		return
	}

	var setting models.StoreSetting
	shippingFee := 50.0
	database.DB.Where("`key` = ?", "shipping_flat_rate").First(&setting)
	if setting.Value != "" {
		if v, err := strconv.ParseFloat(setting.Value, 64); err == nil {
			shippingFee = v
		}
	}

	if input.ShippingFee != nil {
		shippingFee = *input.ShippingFee
	}

	var total float64
	for _, item := range cart.Items {
		if item.SKU == nil {
			continue
		}
		if item.SKU.Stock < item.Quantity {
			c.JSON(http.StatusBadRequest, gin.H{
				"status":  400,
				"message": fmt.Sprintf("สินค้า %s (%s) มีไม่พอ", item.SKU.Label, item.SKU.Label),
				"data":    nil,
			})
			return
		}
		total += item.SKU.Price * float64(item.Quantity)
	}

	grandTotal := total + shippingFee

	receiptNo := fmt.Sprintf("REC-%s-%04d", time.Now().Format("20060102"), time.Now().UnixMilli()%10000)

	tx := database.DB.Begin()

	var items []models.OrderItem
	for _, item := range cart.Items {
		if item.SKU == nil {
			continue
		}
		items = append(items, models.OrderItem{
			SKULabel:    item.SKU.Label,
			Price:       item.SKU.Price,
			Quantity:    item.Quantity,
			WeightGrams: item.SKU.WeightGrams,
		})
	}

	order := models.Order{
		UserID:     user.ID,
		Status:     "pending_payment",
		Total:      total,
		ShippingFee: shippingFee,
		GrandTotal: grandTotal,
		Note:       input.Note,
		ReceiptNo:  receiptNo,
		AddressSnapshot: models.AddressSnapshot{
			Name:     address.Name,
			Phone:    address.Phone,
			Line1:    address.Line1,
			District: address.District,
			City:     address.City,
			Province: address.Province,
			Zip:      address.Zip,
		},
		Items: items,
	}

	if err := tx.Create(&order).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"status": 500, "message": "checkout failed", "data": nil})
		return
	}

	for _, item := range cart.Items {
		if item.SKU == nil {
			continue
		}
		result := tx.Exec("UPDATE product_skus SET stock = stock - ? WHERE id = ? AND stock >= ?",
			item.Quantity, item.SKUID, item.Quantity)
		if result.Error != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"status": 500, "message": "stock deduction failed", "data": nil})
			return
		}
		if result.RowsAffected == 0 {
			tx.Rollback()
			c.JSON(http.StatusBadRequest, gin.H{
				"status":  400,
				"message": fmt.Sprintf("สินค้า %s stock ไม่เพียงพอ", item.SKU.Label),
				"data":    nil,
			})
			return
		}
	}

	tx.Where("cart_id = ?", cart.ID).Delete(&models.CartItem{})
	tx.Commit()

	database.DB.Preload("Items").First(&order, order.ID)

	go func() {
		frontendUrl := os.Getenv("FRONTEND_URL")
		if frontendUrl == "" {
			frontendUrl = "http://localhost:3000"
		}

		var orderItems []mailer.OrderItemData
		for _, item := range order.Items {
			orderItems = append(orderItems, mailer.OrderItemData{
				Label:    item.SKULabel,
				Price:    fmt.Sprintf("%.2f", item.Price),
				Quantity: item.Quantity,
			})
		}

		grandTotal := fmt.Sprintf("%.2f", order.GrandTotal)
		orderLink := fmt.Sprintf("%s/account/orders/%d", frontendUrl, order.ID)

		data := mailer.OrderEmailData{
			ReceiptNo:    order.ReceiptNo,
			CustomerName: user.Name,
			Items:        orderItems,
			GrandTotal:   grandTotal,
			OrderLink:    orderLink,
			Status:       "รอชำระเงิน",
		}

		mailer.SendOrderEmail(user.Email, fmt.Sprintf("คำสั่งซื้อ #%s สำเร็จ — e-shop", order.ReceiptNo), "order-placed", data)

		adminEmail := os.Getenv("ADMIN_EMAIL")
		if adminEmail == "" {
			adminEmail = "admin@tamarind.shop"
		}
		adminLink := fmt.Sprintf("%s/admin/orders/%d", frontendUrl, order.ID)
		adminData := mailer.OrderEmailData{
			ReceiptNo:    order.ReceiptNo,
			CustomerName: user.Name,
			GrandTotal:   grandTotal,
			OrderLink:    adminLink,
		}
		mailer.SendOrderEmail(adminEmail, fmt.Sprintf("ออเดอร์ใหม่ #%s — e-shop", order.ReceiptNo), "admin-new-order", adminData)
	}()

	c.JSON(http.StatusCreated, gin.H{"status": 201, "message": "success", "data": order})
}

func ListOrders(c *gin.Context) {
	user := c.MustGet("user").(*models.User)

	var orders []models.Order
	database.DB.Where("user_id = ?", user.ID).Preload("Items").Order("created_at DESC").Find(&orders)

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": orders})
}

func GetOrder(c *gin.Context) {
	user := c.MustGet("user").(*models.User)
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	var order models.Order
	if err := database.DB.Where("id = ? AND user_id = ?", id, user.ID).Preload("Items").First(&order).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบออเดอร์", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": order})
}

func UploadSlip(c *gin.Context) {
	user := c.MustGet("user").(*models.User)
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	var order models.Order
	if err := database.DB.Where("id = ? AND user_id = ?", id, user.ID).First(&order).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบออเดอร์", "data": nil})
		return
	}

	if order.Status != "pending_payment" {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "ไม่สามารถอัปโหลดสลิปในสถานะนี้", "data": nil})
		return
	}

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "no file", "data": nil})
		return
	}

	ext := filepath.Ext(file.Filename)
	filename := fmt.Sprintf("slip_%d_%d%s", order.ID, time.Now().UnixNano(), ext)

	dir := "./uploads/slips"
	if err := os.MkdirAll(dir, 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"status": 500, "message": "server error", "data": nil})
		return
	}

	dst := filepath.Join(dir, filename)
	if err := c.SaveUploadedFile(file, dst); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"status": 500, "message": "failed to save", "data": nil})
		return
	}

	url := fmt.Sprintf("/uploads/slips/%s", filename)

	database.DB.Model(&order).Update("slip_url", url)

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": gin.H{"slip_url": url}})
}

func AdminListOrders(c *gin.Context) {
	var orders []models.Order
	database.DB.Preload("Items").Preload("User").Order("created_at DESC").Find(&orders)

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": orders})
}

func AdminGetOrder(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	var order models.Order
	if err := database.DB.Preload("Items").Preload("User").First(&order, uint(id)).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบออเดอร์", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": order})
}

func AdminUpdateOrderStatus(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	var input struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": err.Error(), "data": nil})
		return
	}

	validStatuses := map[string]bool{
		"pending_payment": true,
		"confirmed":       true,
		"preparing":       true,
		"shipped":         true,
		"completed":       true,
		"cancelled":       true,
	}
	if !validStatuses[input.Status] {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "สถานะไม่ถูกต้อง", "data": nil})
		return
	}

	var order models.Order
	if err := database.DB.Preload("User").First(&order, uint(id)).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบออเดอร์", "data": nil})
		return
	}

	oldStatus := order.Status
	database.DB.Model(&order).Update("status", input.Status)

	if order.User != nil && oldStatus != input.Status {
		go func() {
			statusLabels := map[string]string{
				"confirmed": "ยืนยันแล้ว",
				"preparing": "กำลังเตรียม",
				"shipped":   "จัดส่งแล้ว",
				"completed": "สำเร็จ",
				"cancelled": "ยกเลิก",
			}

			frontendUrl := os.Getenv("FRONTEND_URL")
			if frontendUrl == "" {
				frontendUrl = "http://localhost:3000"
			}

			data := mailer.OrderEmailData{
				ReceiptNo:    order.ReceiptNo,
				CustomerName: order.User.Name,
				Status:       statusLabels[input.Status],
				OrderLink:    fmt.Sprintf("%s/account/orders/%d", frontendUrl, order.ID),
			}
			mailer.SendOrderEmail(order.User.Email,
				fmt.Sprintf("อัปเดตสถานะออเดอร์ #%s — e-shop", order.ReceiptNo),
				"order-status", data)
		}()
	}

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": order})
}

func AdminConfirmPayment(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	var order models.Order
	if err := database.DB.Preload("User").First(&order, uint(id)).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบออเดอร์", "data": nil})
		return
	}

	if order.Status != "pending_payment" {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "ออเดอร์นี้ไม่รอการยืนยัน", "data": nil})
		return
	}

	if order.SlipURL == "" {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "ยังไม่มีสลิป", "data": nil})
		return
	}

	database.DB.Model(&order).Update("status", "confirmed")

	if order.User != nil {
		go func() {
			frontendUrl := os.Getenv("FRONTEND_URL")
			if frontendUrl == "" {
				frontendUrl = "http://localhost:3000"
			}

			data := mailer.OrderEmailData{
				ReceiptNo:    order.ReceiptNo,
				CustomerName: order.User.Name,
				Status:       "ยืนยันแล้ว",
				OrderLink:    fmt.Sprintf("%s/account/orders/%d", frontendUrl, order.ID),
			}
			mailer.SendOrderEmail(order.User.Email,
				fmt.Sprintf("ยืนยันการชำระเงิน #%s — e-shop", order.ReceiptNo),
				"order-status", data)
		}()
	}

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": order})
}

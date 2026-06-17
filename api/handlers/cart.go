package handlers

import (
	"net/http"
	"strconv"

	"e-commerce/api/database"
	"e-commerce/api/models"

	"github.com/gin-gonic/gin"
)

type AddCartItemInput struct {
	SKUID    uint `json:"sku_id" binding:"required"`
	Quantity int  `json:"quantity" binding:"required,min=1"`
}

func GetCart(c *gin.Context) {
	user := c.MustGet("user").(*models.User)

	var cart models.Cart
	if err := database.DB.Where("user_id = ?", user.ID).Preload("Items.SKU").First(&cart).Error; err != nil {
		cart = models.Cart{UserID: user.ID}
		database.DB.Create(&cart)
	}

	database.DB.Where("cart_id = ?", cart.ID).Preload("SKU").Find(&cart.Items)

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    cart,
	})
}

func AddCartItem(c *gin.Context) {
	user := c.MustGet("user").(*models.User)

	var input AddCartItemInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": err.Error(),
			"data":    nil,
		})
		return
	}

	var sku models.ProductSKU
	if err := database.DB.First(&sku, input.SKUID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"status":  404,
			"message": "ไม่พบสินค้า",
			"data":    nil,
		})
		return
	}

	if sku.Stock < input.Quantity {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": "สินค้าไม่เพียงพอ",
			"data":    nil,
		})
		return
	}

	var cart models.Cart
	database.DB.Where("user_id = ?", user.ID).First(&cart)
	if cart.ID == 0 {
		cart = models.Cart{UserID: user.ID}
		database.DB.Create(&cart)
	}

	var existing models.CartItem
	if err := database.DB.Where("cart_id = ? AND sku_id = ?", cart.ID, input.SKUID).First(&existing).Error; err == nil {
		existing.Quantity += input.Quantity
		database.DB.Save(&existing)
	} else {
		item := models.CartItem{
			CartID:   cart.ID,
			SKUID:    input.SKUID,
			Quantity: input.Quantity,
		}
		database.DB.Create(&item)
	}

	database.DB.Where("cart_id = ?", cart.ID).Preload("SKU").Find(&cart.Items)

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    cart,
	})
}

func UpdateCartItem(c *gin.Context) {
	user := c.MustGet("user").(*models.User)
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	var input struct {
		Quantity int `json:"quantity" binding:"required,min=1"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": err.Error(), "data": nil})
		return
	}

	var item models.CartItem
	if err := database.DB.Joins("JOIN carts ON carts.id = cart_items.cart_id").
		Where("cart_items.id = ? AND carts.user_id = ?", id, user.ID).
		First(&item).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบรายการ", "data": nil})
		return
	}

	item.Quantity = input.Quantity
	database.DB.Save(&item)

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": item})
}

func RemoveCartItem(c *gin.Context) {
	user := c.MustGet("user").(*models.User)
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	if err := database.DB.Joins("JOIN carts ON carts.id = cart_items.cart_id").
		Where("cart_items.id = ? AND carts.user_id = ?", id, user.ID).
		Delete(&models.CartItem{}).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบรายการ", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": nil})
}

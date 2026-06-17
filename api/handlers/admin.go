package handlers

import (
	"net/http"
	"time"

	"e-commerce/api/database"
	"e-commerce/api/models"

	"github.com/gin-gonic/gin"
)

type DashboardStats struct {
	TotalProducts  int64                  `json:"total_products"`
	ActiveProducts int64                  `json:"active_products"`
	TotalOrders    int                    `json:"total_orders"`
	PendingOrders  int                    `json:"pending_orders"`
	Revenue        float64                `json:"revenue"`
	RevenueToday   float64                `json:"revenue_today"`
	OrdersToday    int64                  `json:"orders_today"`
	OrdersByStatus map[string]int         `json:"orders_by_status"`
	RecentOrders   []RecentOrder          `json:"recent_orders"`
	LowStock       []LowStockSKU          `json:"low_stock"`
	OrdersByDay    []DayCount             `json:"orders_by_day"`
	RevenueByDay   []DayRevenue           `json:"revenue_by_day"`
}

type RecentOrder struct {
	ID         uint   `json:"id"`
	ReceiptNo  string `json:"receipt_no"`
	Customer   string `json:"customer"`
	GrandTotal float64 `json:"grand_total"`
	Status     string `json:"status"`
	CreatedAt  string `json:"created_at"`
}

type LowStockSKU struct {
	ID          uint   `json:"id"`
	ProductName string `json:"product_name"`
	Label       string `json:"label"`
	Stock       int    `json:"stock"`
}

type DayCount struct {
	Date  string `json:"date"`
	Count int    `json:"count"`
}

type DayRevenue struct {
	Date    string  `json:"date"`
	Revenue float64 `json:"revenue"`
}

func AdminDashboardStats(c *gin.Context) {
	var stats DashboardStats

	database.DB.Model(&models.Product{}).Count(&stats.TotalProducts)
	database.DB.Model(&models.Product{}).Where("is_active = ?", true).Count(&stats.ActiveProducts)

	type StatusCount struct {
		Status string
		Count  int
	}
	var statusCounts []StatusCount
	database.DB.Model(&models.Order{}).
		Select("status, count(*) as count").
		Group("status").
		Scan(&statusCounts)

	stats.OrdersByStatus = make(map[string]int)
	for _, sc := range statusCounts {
		stats.OrdersByStatus[sc.Status] = sc.Count
		stats.TotalOrders += sc.Count
	}
	stats.PendingOrders = stats.OrdersByStatus["pending_payment"]

	database.DB.Model(&models.Order{}).
		Where("status = ?", "completed").
		Select("COALESCE(SUM(grand_total), 0)").
		Scan(&stats.Revenue)

	today := time.Now().Truncate(24 * time.Hour)
	tomorrow := today.Add(24 * time.Hour)

	database.DB.Model(&models.Order{}).
		Where("status = ? AND created_at >= ? AND created_at < ?", "completed", today, tomorrow).
		Select("COALESCE(SUM(grand_total), 0)").
		Scan(&stats.RevenueToday)

	database.DB.Model(&models.Order{}).
		Where("created_at >= ? AND created_at < ?", today, tomorrow).
		Count(&stats.OrdersToday)

	type orderRow struct {
		ID         uint
		ReceiptNo  string
		GrandTotal float64
		Status     string
		CreatedAt  time.Time
		Name       string
	}
	var rows []orderRow
	database.DB.Model(&models.Order{}).
		Select("orders.id, orders.receipt_no, orders.grand_total, orders.status, orders.created_at, users.name").
		Joins("LEFT JOIN users ON users.id = orders.user_id").
		Order("orders.created_at DESC").
		Limit(5).
		Scan(&rows)

	for _, r := range rows {
		stats.RecentOrders = append(stats.RecentOrders, RecentOrder{
			ID:         r.ID,
			ReceiptNo:  r.ReceiptNo,
			Customer:   r.Name,
			GrandTotal: r.GrandTotal,
			Status:     r.Status,
			CreatedAt:  r.CreatedAt.Format(time.RFC3339),
		})
	}

	type skuRow struct {
		ID          uint
		Label       string
		Stock       int
		ProductName string
	}
	var skuRows []skuRow
	database.DB.Table("product_skus").
		Select("product_skus.id, product_skus.label, product_skus.stock, products.name as product_name").
		Joins("JOIN products ON products.id = product_skus.product_id").
		Where("product_skus.stock < ? AND product_skus.stock > ?", 5, 0).
		Scan(&skuRows)

	for _, s := range skuRows {
		stats.LowStock = append(stats.LowStock, LowStockSKU{
			ID:          s.ID,
			ProductName: s.ProductName,
			Label:       s.Label,
			Stock:       s.Stock,
		})
	}

	for i := 6; i >= 0; i-- {
		day := today.AddDate(0, 0, -i)
		next := day.AddDate(0, 0, 1)
		dateStr := day.Format("2006-01-02")

		var cnt int64
		database.DB.Model(&models.Order{}).
			Where("created_at >= ? AND created_at < ?", day, next).
			Count(&cnt)

		var rev float64
		database.DB.Model(&models.Order{}).
			Where("status = ? AND created_at >= ? AND created_at < ?", "completed", day, next).
			Select("COALESCE(SUM(grand_total), 0)").
			Scan(&rev)

		stats.OrdersByDay = append(stats.OrdersByDay, DayCount{
			Date:  dateStr,
			Count: int(cnt),
		})
		stats.RevenueByDay = append(stats.RevenueByDay, DayRevenue{
			Date:    dateStr,
			Revenue: rev,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    stats,
	})
}

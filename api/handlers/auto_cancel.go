package handlers

import (
	"log"
	"time"

	"e-commerce/api/database"
	"e-commerce/api/models"
)

func StartAutoCancel() {
	go func() {
		for {
			time.Sleep(30 * time.Minute)

			cancelOrders()
		}
	}()

	log.Println("Auto-cancel: started (check every 30min)")
}

func cancelOrders() {
	cutoff := time.Now().Add(-48 * time.Hour)

	result := database.DB.Model(&models.Order{}).
		Where("status = ? AND created_at < ? AND slip_url = ''", "pending_payment", cutoff).
		Update("status", "cancelled")

	if result.Error != nil {
		log.Printf("Auto-cancel: error %v", result.Error)
		return
	}

	if result.RowsAffected > 0 {
		log.Printf("Auto-cancel: cancelled %d unpaid orders", result.RowsAffected)
	}
}

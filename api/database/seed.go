package database

import (
	"log"

	"e-commerce/api/models"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func Seed(db *gorm.DB) {
	if db.Migrator().HasTable(&models.User{}) {
		var count int64
		db.Model(&models.User{}).Count(&count)
		if count > 0 {
			log.Println("Seed skipped: data already exists")
			return
		}
	}

	hash, err := bcrypt.GenerateFromPassword([]byte("admin123"), bcrypt.DefaultCost)
	if err != nil {
		log.Fatalf("Failed to hash password: %v", err)
	}

	admin := models.User{
		Email:        "admin@tamarind.shop",
		PasswordHash: string(hash),
		Name:         "Admin",
		Phone:        "0812345678",
		Role:         "admin",
	}
	db.Create(&admin)
	log.Println("Admin user created: admin@tamarind.shop / admin123")

	categories := []models.Category{
		{Name: "มะขามเปียก", Slug: "tamarind-wet", SortOrder: 1},
		{Name: "มะขามหวาน", Slug: "tamarind-sweet", SortOrder: 2},
		{Name: "มะขามแปรรูป", Slug: "tamarind-processed", SortOrder: 3},
	}
	for _, c := range categories {
		db.Create(&c)
	}
	log.Println("Categories seeded")

	bank := models.BankAccount{
		BankName:      "ธนาคารกสิกรไทย",
		AccountNumber: "xxx-x-xxxxx-x",
		AccountName:   "e-shop",
		IsActive:      true,
		SortOrder:     1,
	}
	db.Create(&bank)
	log.Println("Bank account seeded (placeholder — update account number in admin)")

	settings := []models.StoreSetting{
		{Key: "store_name", Value: "e-shop"},
		{Key: "shipping_flat_rate", Value: "50"},
		{Key: "free_shipping_min", Value: "500"},
		{Key: "contact_phone", Value: "081-234-5678"},
		{Key: "contact_line", Value: "@tamarindshop"},
	}
	for _, s := range settings {
		db.Create(&s)
	}
	log.Println("Store settings seeded")
}

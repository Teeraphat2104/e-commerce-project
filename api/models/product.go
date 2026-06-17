package models

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"
)

type Category struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:255;not null" json:"name"`
	Slug      string    `gorm:"uniqueIndex;size:255;not null" json:"slug"`
	SortOrder int       `gorm:"default:0" json:"sort_order"`
	CreatedAt time.Time `json:"created_at"`
}

type Product struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	CategoryID  *uint          `gorm:"index" json:"category_id"`
	Category    *Category      `json:"category,omitempty"`
	Name        string         `gorm:"size:255;not null" json:"name"`
	Slug        string         `gorm:"uniqueIndex;size:255;not null" json:"slug"`
	Description string         `gorm:"type:text" json:"description"`
	Images      JSONArray      `gorm:"type:json" json:"images"`
	IsActive    bool           `gorm:"default:true" json:"is_active"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	SKUs        []ProductSKU   `json:"skus,omitempty"`
}

type ProductSKU struct {
	ID           uint    `gorm:"primaryKey" json:"id"`
	ProductID    uint    `gorm:"index;not null" json:"product_id"`
	Label        string  `gorm:"size:255;not null" json:"label"`
	Price        float64 `gorm:"type:decimal(12,2);not null" json:"price"`
	WeightGrams  int     `gorm:"not null" json:"weight_grams"`
	Stock        int     `gorm:"default:0" json:"stock"`
	IsActive     bool    `gorm:"default:true" json:"is_active"`
}

type JSONArray []string

func (a JSONArray) Value() (driver.Value, error) {
	return json.Marshal(a)
}

func (a *JSONArray) Scan(value interface{}) error {
	bytes, ok := value.([]byte)
	if !ok {
		return errors.New("type assertion to []byte failed")
	}
	return json.Unmarshal(bytes, a)
}

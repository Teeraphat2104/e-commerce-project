package models

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"
)

type Order struct {
	ID              uint             `gorm:"primaryKey" json:"id"`
	UserID          uint             `gorm:"index;not null" json:"user_id"`
	User            *User            `json:"user,omitempty"`
	Status          string           `gorm:"size:50;default:pending_payment" json:"status"`
	Total           float64          `gorm:"type:decimal(12,2)" json:"total"`
	ShippingFee     float64          `gorm:"type:decimal(12,2);default:0" json:"shipping_fee"`
	GrandTotal      float64          `gorm:"type:decimal(12,2)" json:"grand_total"`
	Note            string           `gorm:"type:text" json:"note"`
	SlipURL         string           `gorm:"size:500" json:"slip_url"`
	ReceiptNo       string           `gorm:"size:50;uniqueIndex" json:"receipt_no"`
	AddressSnapshot AddressSnapshot  `gorm:"type:json" json:"address_snapshot"`
	CreatedAt       time.Time        `json:"created_at"`
	UpdatedAt       time.Time        `json:"updated_at"`
	Items           []OrderItem      `json:"items,omitempty"`
}

type OrderItem struct {
	ID          uint    `gorm:"primaryKey" json:"id"`
	OrderID     uint    `gorm:"index;not null" json:"order_id"`
	SKULabel    string  `gorm:"size:255" json:"sku_label"`
	Price       float64 `gorm:"type:decimal(12,2)" json:"price"`
	Quantity    int     `json:"quantity"`
	WeightGrams int     `json:"weight_grams"`
}

type AddressSnapshot struct {
	Name     string `json:"name"`
	Phone    string `json:"phone"`
	Line1    string `json:"line1"`
	District string `json:"district"`
	City     string `json:"city"`
	Province string `json:"province"`
	Zip      string `json:"zip"`
}

func (a AddressSnapshot) Value() (driver.Value, error) {
	return json.Marshal(a)
}

func (a *AddressSnapshot) Scan(value interface{}) error {
	bytes, ok := value.([]byte)
	if !ok {
		return errors.New("type assertion to []byte failed")
	}
	return json.Unmarshal(bytes, a)
}

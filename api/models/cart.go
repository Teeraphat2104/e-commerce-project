package models

import "time"

type Cart struct {
	ID        uint       `gorm:"primaryKey" json:"id"`
	UserID    uint       `gorm:"uniqueIndex;not null" json:"user_id"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
	Items     []CartItem `json:"items,omitempty"`
}

type CartItem struct {
	ID       uint `gorm:"primaryKey" json:"id"`
	CartID   uint `gorm:"index;not null" json:"cart_id"`
	SKUID    uint `gorm:"index;not null" json:"sku_id"`
	Quantity int  `gorm:"not null;default:1" json:"quantity"`
	SKU      *ProductSKU `gorm:"foreignKey:SKUID" json:"sku,omitempty"`
}

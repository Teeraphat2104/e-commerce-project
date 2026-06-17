package models

import "time"

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Email        string    `gorm:"uniqueIndex;size:255;not null" json:"email"`
	PasswordHash string    `gorm:"size:255;not null" json:"-"`
	Name         string    `gorm:"size:255;not null" json:"name"`
	Phone        string    `gorm:"size:20" json:"phone"`
	Role         string    `gorm:"size:20;default:customer" json:"role"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Address struct {
	ID       uint   `gorm:"primaryKey" json:"id"`
	UserID   uint   `gorm:"index;not null" json:"user_id"`
	Label    string `gorm:"size:100" json:"label"`
	Name     string `gorm:"size:255;not null" json:"name"`
	Phone    string `gorm:"size:20;not null" json:"phone"`
	Line1    string `gorm:"size:500;not null" json:"line1"`
	District string `gorm:"size:255" json:"district"`
	City     string `gorm:"size:255" json:"city"`
	Province string `gorm:"size:255" json:"province"`
	Zip      string `gorm:"size:10" json:"zip"`
}

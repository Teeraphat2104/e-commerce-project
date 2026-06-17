package models

type BankAccount struct {
	ID            uint   `gorm:"primaryKey" json:"id"`
	BankName      string `gorm:"size:100;not null" json:"bank_name"`
	AccountNumber string `gorm:"size:50;not null" json:"account_number"`
	AccountName   string `gorm:"size:255;not null" json:"account_name"`
	IsActive      bool   `gorm:"default:true" json:"is_active"`
	SortOrder     int    `gorm:"default:0" json:"sort_order"`
}

type StoreSetting struct {
	ID    uint   `gorm:"primaryKey" json:"id"`
	Key   string `gorm:"uniqueIndex;size:255;not null" json:"key"`
	Value string `gorm:"type:text" json:"value"`
}

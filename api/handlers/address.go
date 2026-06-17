package handlers

import (
	"net/http"
	"strconv"

	"e-commerce/api/database"
	"e-commerce/api/models"

	"github.com/gin-gonic/gin"
)

type AddressInput struct {
	Label    string `json:"label"`
	Name     string `json:"name" binding:"required"`
	Phone    string `json:"phone" binding:"required"`
	Line1    string `json:"line1" binding:"required"`
	District string `json:"district"`
	City     string `json:"city"`
	Province string `json:"province"`
	Zip      string `json:"zip"`
}

func ListAddresses(c *gin.Context) {
	user := c.MustGet("user").(*models.User)

	var addresses []models.Address
	database.DB.Where("user_id = ?", user.ID).Find(&addresses)

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    addresses,
	})
}

func CreateAddress(c *gin.Context) {
	user := c.MustGet("user").(*models.User)

	var input AddressInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": err.Error(), "data": nil})
		return
	}

	addr := models.Address{
		UserID:   user.ID,
		Label:    input.Label,
		Name:     input.Name,
		Phone:    input.Phone,
		Line1:    input.Line1,
		District: input.District,
		City:     input.City,
		Province: input.Province,
		Zip:      input.Zip,
	}

	database.DB.Create(&addr)

	c.JSON(http.StatusCreated, gin.H{"status": 201, "message": "success", "data": addr})
}

func UpdateAddress(c *gin.Context) {
	user := c.MustGet("user").(*models.User)
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	var addr models.Address
	if err := database.DB.Where("id = ? AND user_id = ?", id, user.ID).First(&addr).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบที่อยู่", "data": nil})
		return
	}

	var input AddressInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": err.Error(), "data": nil})
		return
	}

	addr.Label = input.Label
	addr.Name = input.Name
	addr.Phone = input.Phone
	addr.Line1 = input.Line1
	addr.District = input.District
	addr.City = input.City
	addr.Province = input.Province
	addr.Zip = input.Zip

	database.DB.Save(&addr)

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": addr})
}

func DeleteAddress(c *gin.Context) {
	user := c.MustGet("user").(*models.User)
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "invalid id", "data": nil})
		return
	}

	if err := database.DB.Where("id = ? AND user_id = ?", id, user.ID).Delete(&models.Address{}).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"status": 404, "message": "ไม่พบที่อยู่", "data": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": nil})
}

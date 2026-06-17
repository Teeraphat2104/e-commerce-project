package handlers

import (
	"fmt"
	"net/http"
	"os"
	"time"

	"e-commerce/api/database"
	"e-commerce/api/mailer"
	"e-commerce/api/models"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

type ForgotPasswordInput struct {
	Email string `json:"email" binding:"required,email"`
}

type ResetPasswordInput struct {
	Token    string `json:"token" binding:"required"`
	Password string `json:"password" binding:"required,min=6"`
}

func ForgotPassword(c *gin.Context) {
	var input ForgotPasswordInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": err.Error(), "data": nil})
		return
	}

	var user models.User
	if err := database.DB.Where("email = ?", input.Email).First(&user).Error; err != nil {
		c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": nil})
		return
	}

	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		secret = "change-me-in-production"
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": user.ID,
		"purpose": "reset_password",
		"exp":     time.Now().Add(15 * time.Minute).Unix(),
	})

	tokenStr, err := token.SignedString([]byte(secret))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"status": 500, "message": "server error", "data": nil})
		return
	}

	frontendUrl := os.Getenv("FRONTEND_URL")
	if frontendUrl == "" {
		frontendUrl = "http://localhost:3000"
	}
	resetLink := fmt.Sprintf("%s/auth/reset-password?token=%s", frontendUrl, tokenStr)

	mailer.SendForgotPasswordEmail(user.Email, "รีเซ็ตรหัสผ่าน — e-shop", mailer.ForgotPasswordData{
		Name: user.Name,
		Link: resetLink,
	})

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": nil})
}

func ResetPassword(c *gin.Context) {
	var input ResetPasswordInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": err.Error(), "data": nil})
		return
	}

	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		secret = "change-me-in-production"
	}

	parsed, err := jwt.Parse(input.Token, func(t *jwt.Token) (interface{}, error) {
		return []byte(secret), nil
	})
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "ลิงก์ไม่ถูกต้องหรือหมดอายุ", "data": nil})
		return
	}

	claims, ok := parsed.Claims.(jwt.MapClaims)
	if !ok || !parsed.Valid {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "ลิงก์ไม่ถูกต้อง", "data": nil})
		return
	}

	if claims["purpose"] != "reset_password" {
		c.JSON(http.StatusBadRequest, gin.H{"status": 400, "message": "ลิงก์ไม่ถูกต้อง", "data": nil})
		return
	}

	userID := uint(claims["user_id"].(float64))

	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"status": 500, "message": "server error", "data": nil})
		return
	}

	database.DB.Model(&models.User{}).Where("id = ?", userID).Update("password_hash", string(hash))

	c.JSON(http.StatusOK, gin.H{"status": 200, "message": "success", "data": nil})
}

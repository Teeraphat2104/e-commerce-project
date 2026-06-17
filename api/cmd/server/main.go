package main

import (
	"log"
	"os"

	"e-commerce/api/database"
	"e-commerce/api/handlers"
	"e-commerce/api/mailer"
	"e-commerce/api/middleware"

	"github.com/gin-gonic/gin"
)

func main() {
	database.Connect()
	database.Migrate()
	database.Seed(database.DB)
	mailer.Init()
	handlers.StartAutoCancel()

	r := gin.Default()

	r.Use(func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "http://localhost:3000")
		c.Header("Access-Control-Allow-Credentials", "true")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	api := r.Group("/api/v1")
	{
		auth := api.Group("/auth")
		{
			auth.POST("/register", handlers.Register)
			auth.POST("/login", handlers.Login)
			auth.GET("/me", middleware.AuthRequired(), handlers.Me)
			auth.POST("/logout", middleware.AuthRequired(), handlers.Logout)
			auth.POST("/forgot-password", handlers.ForgotPassword)
			auth.POST("/reset-password", handlers.ResetPassword)
		}

		products := api.Group("/products")
		{
			products.GET("", handlers.ListProducts)
			products.GET("/:slug", handlers.GetProduct)
		}

		categories := api.Group("/categories")
		{
			categories.GET("", handlers.ListCategories)
		}

		cart := api.Group("/cart")
		cart.Use(middleware.AuthRequired())
		{
			cart.GET("", handlers.GetCart)
			cart.POST("/items", handlers.AddCartItem)
			cart.PUT("/items/:id", handlers.UpdateCartItem)
			cart.DELETE("/items/:id", handlers.RemoveCartItem)
		}

		addresses := api.Group("/addresses")
		addresses.Use(middleware.AuthRequired())
		{
			addresses.GET("", handlers.ListAddresses)
			addresses.POST("", handlers.CreateAddress)
			addresses.PUT("/:id", handlers.UpdateAddress)
			addresses.DELETE("/:id", handlers.DeleteAddress)
		}

		orders := api.Group("/orders")
		orders.Use(middleware.AuthRequired())
		{
			orders.GET("", handlers.ListOrders)
			orders.POST("", handlers.Checkout)
			orders.GET("/:id", handlers.GetOrder)
			orders.POST("/:id/slip", handlers.UploadSlip)
		}

		upload := api.Group("/upload")
		{
			upload.POST("", middleware.AuthRequired(), handlers.UploadFile)
		}

		admin := api.Group("/admin")
		admin.Use(middleware.AuthRequired(), middleware.AdminRequired())
		{
			admin.GET("/products", handlers.AdminAllProducts)
			admin.GET("/products/:id", handlers.GetAdminProduct)
			admin.POST("/products", handlers.CreateProduct)
			admin.PUT("/products/:id", handlers.UpdateProduct)
			admin.DELETE("/products/:id", handlers.DeleteProduct)
			admin.POST("/categories", handlers.CreateCategory)
			admin.GET("/orders", handlers.AdminListOrders)
			admin.GET("/orders/:id", handlers.AdminGetOrder)
			admin.PUT("/orders/:id/status", handlers.AdminUpdateOrderStatus)
			admin.POST("/orders/:id/confirm", handlers.AdminConfirmPayment)
			admin.GET("/stats", handlers.AdminDashboardStats)
		}
	}

	r.Static("/uploads", "./uploads")

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on :%s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

package handlers

import (
	"fmt"
	"log"
	"math"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"e-commerce/api/database"
	"e-commerce/api/models"

	"github.com/gin-gonic/gin"
)

type ProductInput struct {
	CategoryID  *uint             `json:"category_id"`
	Name        string            `json:"name" binding:"required"`
	Description string            `json:"description"`
	Images      []string          `json:"images"`
	IsActive    *bool             `json:"is_active"`
	SKUs        []ProductSKUInput `json:"skus"`
}

type ProductSKUInput struct {
	Label       string  `json:"label" binding:"required"`
	Price       float64 `json:"price" binding:"required"`
	WeightGrams int     `json:"weight_grams" binding:"required"`
	Stock       int     `json:"stock"`
	IsActive    *bool   `json:"is_active"`
}

func slugify(s string) string {
	s = strings.ToLower(s)
	s = strings.TrimSpace(s)
	s = strings.ReplaceAll(s, " ", "-")
	s = strings.ReplaceAll(s, "/", "-")
	s = strings.ReplaceAll(s, "\\", "-")
	return s
}

func ListProducts(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	category := c.Query("category")
	search := c.Query("search")
	sort := c.DefaultQuery("sort", "created_at_desc")

	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 20
	}

	offset := (page - 1) * limit

	db := database.DB.Model(&models.Product{}).Where("is_active = ?", true)

	if category != "" {
		db = db.Where("category_id = ?", category)
	}

	if search != "" {
		db = db.Where("name LIKE ?", "%"+search+"%")
	}

	switch sort {
	case "price_asc":
		db = db.Order("price ASC")
	case "price_desc":
		db = db.Order("price DESC")
	case "name_asc":
		db = db.Order("name ASC")
	case "name_desc":
		db = db.Order("name DESC")
	default:
		db = db.Order("created_at DESC")
	}

	var total int64
	db.Count(&total)

	var products []models.Product
	db.Preload("SKUs", "is_active = ?", true).
		Preload("Category").
		Offset(offset).Limit(limit).
		Find(&products)

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    products,
		"meta": gin.H{
			"page":      page,
			"per_page":  limit,
			"total":     total,
			"last_page": int(math.Ceil(float64(total) / float64(limit))),
		},
	})
}

func GetProduct(c *gin.Context) {
	slug := c.Param("slug")

	var product models.Product
	if err := database.DB.
		Preload("SKUs", "is_active = ?", true).
		Preload("Category").
		Where("slug = ?", slug).
		First(&product).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"status":  404,
			"message": "ไม่พบสินค้า",
			"data":    nil,
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    product,
	})
}

func CreateProduct(c *gin.Context) {
	var input ProductInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": err.Error(),
			"data":    nil,
		})
		return
	}

	slug := slugify(input.Name)

	exists := database.DB.Where("slug = ?", slug).First(&models.Product{}).Error == nil
	if exists {
		slug = fmt.Sprintf("%s-%d", slug, time.Now().Unix())
	}

	isActive := true
	if input.IsActive != nil {
		isActive = *input.IsActive
	}

	product := models.Product{
		CategoryID:  input.CategoryID,
		Name:        input.Name,
		Slug:        slug,
		Description: input.Description,
		Images:      models.JSONArray(input.Images),
		IsActive:    isActive,
	}

	tx := database.DB.Begin()

	if err := tx.Create(&product).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  500,
			"message": "failed to create product",
			"data":    nil,
		})
		return
	}

	for _, skuInput := range input.SKUs {
		skuIsActive := true
		if skuInput.IsActive != nil {
			skuIsActive = *skuInput.IsActive
		}

		sku := models.ProductSKU{
			ProductID:   product.ID,
			Label:       skuInput.Label,
			Price:       skuInput.Price,
			WeightGrams: skuInput.WeightGrams,
			Stock:       skuInput.Stock,
			IsActive:    skuIsActive,
		}
		if err := tx.Create(&sku).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{
				"status":  500,
				"message": "failed to create SKU",
				"data":    nil,
			})
			return
		}
	}

	tx.Commit()

	database.DB.Preload("SKUs").
		Preload("Category").
		First(&product, product.ID)

	c.JSON(http.StatusCreated, gin.H{
		"status":  201,
		"message": "success",
		"data":    product,
	})
}

func UpdateProduct(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": "invalid id",
			"data":    nil,
		})
		return
	}

	var product models.Product
	if err := database.DB.First(&product, uint(id)).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"status":  404,
			"message": "ไม่พบสินค้า",
			"data":    nil,
		})
		return
	}

	var input ProductInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": err.Error(),
			"data":    nil,
		})
		return
	}

	if input.Name != "" {
		product.Name = input.Name
		slug := slugify(input.Name)
		if slug != product.Slug {
			exists := database.DB.Where("slug = ? AND id != ?", slug, product.ID).First(&models.Product{}).Error == nil
			if !exists {
				product.Slug = slug
			}
		}
	}
	if input.CategoryID != nil {
		product.CategoryID = input.CategoryID
	}
	if input.Description != "" {
		product.Description = input.Description
	}
	if input.Images != nil {
		product.Images = models.JSONArray(input.Images)
	}
	if input.IsActive != nil {
		product.IsActive = *input.IsActive
	}

	tx := database.DB.Begin()

	if err := tx.Save(&product).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  500,
			"message": "failed to update product",
			"data":    nil,
		})
		return
	}

	if input.SKUs != nil {
		tx.Where("product_id = ?", product.ID).Delete(&models.ProductSKU{})
		for _, skuInput := range input.SKUs {
			skuIsActive := true
			if skuInput.IsActive != nil {
				skuIsActive = *skuInput.IsActive
			}
			sku := models.ProductSKU{
				ProductID:   product.ID,
				Label:       skuInput.Label,
				Price:       skuInput.Price,
				WeightGrams: skuInput.WeightGrams,
				Stock:       skuInput.Stock,
				IsActive:    skuIsActive,
			}
			if err := tx.Create(&sku).Error; err != nil {
				tx.Rollback()
				c.JSON(http.StatusInternalServerError, gin.H{
					"status":  500,
					"message": "failed to update SKU",
					"data":    nil,
				})
				return
			}
		}
	}

	tx.Commit()

	database.DB.Preload("SKUs").
		Preload("Category").
		First(&product, product.ID)

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    product,
	})
}

func DeleteProduct(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": "invalid id",
			"data":    nil,
		})
		return
	}

	var product models.Product
	if err := database.DB.First(&product, uint(id)).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"status":  404,
			"message": "ไม่พบสินค้า",
			"data":    nil,
		})
		return
	}

	database.DB.Where("product_id = ?", product.ID).Delete(&models.ProductSKU{})
	database.DB.Delete(&product)

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    nil,
	})
}

func ListCategories(c *gin.Context) {
	var categories []models.Category
	database.DB.Order("sort_order ASC").Find(&categories)

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    categories,
	})
}

func CreateCategory(c *gin.Context) {
	var input struct {
		Name string `json:"name" binding:"required"`
		Slug string `json:"slug"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": err.Error(),
			"data":    nil,
		})
		return
	}

	if input.Slug == "" {
		input.Slug = slugify(input.Name)
	}

	category := models.Category{
		Name: input.Name,
		Slug: input.Slug,
	}

	if err := database.DB.Create(&category).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  500,
			"message": "failed to create category",
			"data":    nil,
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"status":  201,
		"message": "success",
		"data":    category,
	})
}

func UploadFile(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": "no file provided",
			"data":    nil,
		})
		return
	}

	ext := filepath.Ext(file.Filename)
	filename := fmt.Sprintf("%d%s", time.Now().UnixNano(), ext)

	uploadDir := "./uploads"
	subdir := c.DefaultQuery("type", "products")
	dir := filepath.Join(uploadDir, subdir)

	if err := os.MkdirAll(dir, 0755); err != nil {
		log.Printf("Failed to create upload dir: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  500,
			"message": "server error",
			"data":    nil,
		})
		return
	}

	dst := filepath.Join(dir, filename)
	if err := c.SaveUploadedFile(file, dst); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  500,
			"message": "failed to save file",
			"data":    nil,
		})
		return
	}

	url := fmt.Sprintf("/uploads/%s/%s", subdir, filename)

	c.JSON(http.StatusCreated, gin.H{
		"status":  201,
		"message": "success",
		"data": gin.H{
			"url": url,
		},
	})
}

func AdminAllProducts(c *gin.Context) {
	var products []models.Product
	database.DB.Preload("SKUs").Preload("Category").Order("created_at DESC").Find(&products)

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    products,
	})
}

func GetAdminProduct(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  400,
			"message": "invalid id",
			"data":    nil,
		})
		return
	}

	var product models.Product
	if err := database.DB.Preload("SKUs").Preload("Category").First(&product, uint(id)).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"status":  404,
			"message": "ไม่พบสินค้า",
			"data":    nil,
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  200,
		"message": "success",
		"data":    product,
	})
}



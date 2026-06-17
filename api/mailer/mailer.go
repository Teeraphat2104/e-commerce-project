package mailer

import (
	"bytes"
	"fmt"
	"html/template"
	"log"
	"net/smtp"
	"os"
	"path/filepath"
)

type OrderEmailData struct {
	ReceiptNo   string
	CustomerName string
	Items       []OrderItemData
	Total       string
	ShippingFee string
	GrandTotal  string
	Status      string
	OrderLink   string
}

type OrderItemData struct {
	Label    string
	Price    string
	Quantity int
}

type ForgotPasswordData struct {
	Name string
	Link string
}

var templates *template.Template

func Init() {
	templatesDir := "./templates/email"
	if _, err := os.Stat(templatesDir); os.IsNotExist(err) {
		log.Println("Mailer: no templates directory, email disabled")
		return
	}

	var err error
	templates, err = template.ParseGlob(filepath.Join(templatesDir, "*.html"))
	if err != nil {
		log.Printf("Mailer: failed to load templates: %v", err)
		return
	}

	log.Println("Mailer: initialized")
}

func SendOrderEmail(to, subject, templateName string, data OrderEmailData) {
	send(to, subject, templateName, data)
}

func SendForgotPasswordEmail(to, subject string, data ForgotPasswordData) {
	send(to, subject, "forgot-password", data)
}

func send(to, subject, templateName string, data interface{}) {
	if templates == nil {
		log.Println("Mailer: templates not loaded, skipping email")
		return
	}

	apiKey := os.Getenv("RESEND_API_KEY")
	if apiKey == "" {
		log.Println("Mailer: RESEND_API_KEY not set, skipping email")
		return
	}

	var body bytes.Buffer
	if err := templates.ExecuteTemplate(&body, templateName+".html", data); err != nil {
		log.Printf("Mailer: template error: %v", err)
		return
	}

	from := os.Getenv("EMAIL_FROM")
	if from == "" {
		from = "e-shop <noreply@tamarind.shop>"
	}

	err := sendViaResend(apiKey, from, to, subject, body.String())
	if err != nil {
		log.Printf("Mailer: failed to send: %v", err)
		return
	}

	log.Printf("Mailer: email sent to %s (subject: %s)", to, subject)
}

type resendPayload struct {
	From    string `json:"from"`
	To      string `json:"to"`
	Subject string `json:"subject"`
	Html    string `json:"html"`
}

func sendViaResend(apiKey, from, to, subject, html string) error {
	if apiKey == "" {
		return nil
	}

	host := os.Getenv("SMTP_HOST")
	port := os.Getenv("SMTP_PORT")
	user := os.Getenv("SMTP_USER")
	pass := os.Getenv("SMTP_PASS")

	if host == "" {
		return nil
	}

	auth := smtp.PlainAuth("", user, pass, host)
	msg := fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n%s", from, to, subject, html)
	return smtp.SendMail(host+":"+port, auth, user, []string{to}, []byte(msg))
}

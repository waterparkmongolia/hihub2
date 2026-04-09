import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // QPay API Proxy
  app.post("/api/qpay/invoice", async (req, res) => {
    const { QPAY_USERNAME, QPAY_PASSWORD, QPAY_API_URL, QPAY_INVOICE_CODE } = process.env;

    if (!QPAY_USERNAME || !QPAY_PASSWORD || !QPAY_API_URL || !QPAY_INVOICE_CODE) {
      console.warn("QPay credentials or invoice code missing. Returning mock response for demo purposes.");
      return res.json({
        invoice_id: "MOCK-INV-" + Date.now(),
        qr_text: "MOCK-QR-DATA",
        qr_image: "https://picsum.photos/seed/qr/200",
        qPay_shortUrl: "https://qpay.mn/mock",
        is_mock: true,
        message: "Please set QPAY_USERNAME, QPAY_PASSWORD, QPAY_API_URL, and QPAY_INVOICE_CODE in the Secrets panel for real integration."
      });
    }

    try {
      const { amount, description } = req.body;
      
      // 1. Get Access Token
      const authResponse = await axios.post(`${QPAY_API_URL}/auth/token`, null, {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${QPAY_USERNAME}:${QPAY_PASSWORD}`).toString('base64')}`
        }
      });
      
      const accessToken = authResponse.data.access_token;

      // 2. Create Invoice
      const invoiceResponse = await axios.post(`${QPAY_API_URL}/invoice`, {
        invoice_code: QPAY_INVOICE_CODE,
        sender_invoice_no: `INV-${Date.now()}`,
        invoice_receiver_code: "TERMINAL",
        invoice_description: description || "HiHub Pro Membership Upgrade",
        amount: amount || 1000,
        callback_url: `${process.env.APP_URL}/api/qpay/callback`
      }, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      res.json(invoiceResponse.data);
    } catch (error: any) {
      const errorDetail = error.response?.data || error.message;
      console.error("QPay Error Detail:", errorDetail);
      res.status(500).json({ 
        error: "Failed to create QPay invoice",
        detail: errorDetail
      });
    }
  });

  app.post("/api/qpay/check", async (req, res) => {
    const { QPAY_USERNAME, QPAY_PASSWORD, QPAY_API_URL } = process.env;
    const { invoice_id, is_mock } = req.body;

    if (is_mock) {
      // For mock mode, we'll just return PAID after 5 seconds of the invoice being created
      // Since we don't store state, we'll just return PAID for now to make the demo smooth
      return res.json({ invoice_status: "PAID" });
    }

    if (!QPAY_USERNAME || !QPAY_PASSWORD || !QPAY_API_URL) {
      return res.status(400).json({ error: "QPay credentials missing" });
    }

    try {
      // 1. Get Access Token
      const authResponse = await axios.post(`${QPAY_API_URL}/auth/token`, null, {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${QPAY_USERNAME}:${QPAY_PASSWORD}`).toString('base64')}`
        }
      });
      
      const accessToken = authResponse.data.access_token;

      // 2. Check Payment
      const checkResponse = await axios.post(`${QPAY_API_URL}/payment/check`, {
        object_type: "INVOICE",
        object_id: invoice_id,
        offset: {
          page_number: 1,
          page_limit: 100
        }
      }, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      // QPay returns payment info. If paid, it will have a non-empty rows array or specific status
      const isPaid = checkResponse.data.paid_amount > 0 || checkResponse.data.rows?.length > 0;
      res.json({ invoice_status: isPaid ? "PAID" : "PENDING" });
    } catch (error: any) {
      console.error("QPay Check Error:", error.response?.data || error.message);
      res.status(500).json({ error: "Failed to check QPay status" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

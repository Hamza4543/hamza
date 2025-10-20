require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465, // true for 465
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// اختبار الاتصال لمساعدة التصحيح
transporter.verify().then(() => {
  console.log('SMTP ready');
}).catch(err => {
  console.warn('SMTP verify failed — تأكد من إعدادات .env', err.message);
});

// مسار استقبال الطلبات
app.post('/api/order', async (req, res) => {
  try {
    const { name, phone, address, boxSize, quantity, notes } = req.body;

    if (!name || !phone || !address || !boxSize || !quantity) {
      return res.status(400).json({ error: 'يرجى تعبئة الحقول المطلوبة' });
    }

    const total = Number(quantity) * (boxSize === '50' ? 50000 : boxSize === '100' ? 100000 : 150000);

    const order = {
      id: Date.now(),
      name, phone, address, boxSize, quantity, notes: notes || '', total,
      createdAt: new Date().toISOString()
    };

    // احفظ محليًا في orders.json (اختياري)
    try {
      const ordersPath = path.join(__dirname, 'orders.json');
      let orders = [];
      if (fs.existsSync(ordersPath)) {
        orders = JSON.parse(fs.readFileSync(ordersPath));
      }
      orders.push(order);
      fs.writeFileSync(ordersPath, JSON.stringify(orders, null, 2));
    } catch (e) {
      console.warn('تعذّر حفظ الطلب محليًا:', e.message);
    }

    // أرسل إيميل
    const mailOptions = {
      from: process.env.SMTP_USER,
      to: process.env.RECEIVER_EMAIL,
      subject: `طلب جديد - Mango Box (#${order.id})`,
      text: `طلب جديد:\n\n${JSON.stringify(order, null, 2)}`,
      html: `
        <h2>طلب جديد — Mango Box</h2>
        <p><strong>الاسم:</strong> ${order.name}</p>
        <p><strong>الهاتف:</strong> ${order.phone}</p>
        <p><strong>العنوان:</strong> ${order.address}</p>
        <p><strong>حجم الصندوق:</strong> ${order.boxSize} ألف</p>
        <p><strong>الكمية:</strong> ${order.quantity}</p>
        <p><strong>المبلغ الإجمالي:</strong> ${order.total.toLocaleString()} ل.س</p>
        <p><strong>ملاحظات:</strong> ${order.notes}</p>
        <p><em>تم الإنشاء في ${order.createdAt}</em></p>
      `
    };

    await transporter.sendMail(mailOptions);

    return res.json({ success: true, order });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'حدث خطأ أثناء معالجة الطلب' });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
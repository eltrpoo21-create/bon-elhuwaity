const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { success: false, message: "تم حظر المحاولات مؤقتاً لكثرة الأخطاء، حاول بعد 15 دقيقة." }
});

const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASS = process.env.ADMIN_PASS || "Muhammad2005";
const SECRET_TOKEN = process.env.SECRET_TOKEN || "HUWAITY_SECURE_KEY_2026";

const DATA_FILE = path.join(__dirname, 'data.json');
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({
        products: [
            { id: 1, name: "توليفة الحويطي المخصوصة", price: "حسب الوزن", desc: "أجود حبوب البن المحمصة بعناية على ذوقك مع تحويجة الحويطي الأصلية.", img: "https://unsplash.com" },
            { id: 2, name: "بن سادة (فاتح / وسط / غامق)", price: "حسب الوزن", desc: "بن نقي 100% يُطحن طازجاً أمامك بالدرجة التي تفضلها.", img: "https://unsplash.com" },
            { id: 3, name: "بن محوج سوبر", price: "حسب الوزن", desc: "غني بالحبهان الفاخر والمستكة لرائحة ومذاق لا يُقاوم.", img: "https://unsplash.com" }
        ],
        orders: []
    }, null, 2));
}

const readData = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const writeData = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
const sanitize = (str) => String(str || '').replace(/[<>]/g, '').trim();

const verifyAdmin = (req, res, next) => {
    const token = req.headers['authorization'];
    if (token === SECRET_TOKEN) return next();
    res.status(403).json({ success: false, message: "غير مصرح لك بالدخول!" });
};

app.post('/api/login', loginLimiter, (req, res) => {
    const { username, password } = req.body;
    if (username === ADMIN_USER && password === ADMIN_PASS) {
        res.json({ success: true, token: SECRET_TOKEN });
    } else {
        res.status(401).json({ success: false, message: "بيانات الدخول غير صحيحة!" });
    }
});

app.get('/api/products', (req, res) => {
    res.json(readData().products);
});

app.post('/api/products', verifyAdmin, (req, res) => {
    const data = readData();
    const newProd = {
        id: Date.now(),
        name: sanitize(req.body.name),
        price: sanitize(req.body.price),
        desc: sanitize(req.body.desc),
        img: sanitize(req.body.img) || "https://unsplash.com"
    };
    data.products.unshift(newProd);
    writeData(data);
    res.json({ success: true, product: newProd });
});

app.delete('/api/products/:id', verifyAdmin, (req, res) => {
    const data = readData();
    data.products = data.products.filter(p => p.id != req.params.id);
    writeData(data);
    res.json({ success: true });
});

app.post('/api/orders', (req, res) => {
    const data = readData();
    const newOrder = {
        id: Date.now(),
        date: new Date().toLocaleString('ar-EG'),
        custName: sanitize(req.body.custName) || "عميل نقدي",
        custPhone: sanitize(req.body.custPhone) || "-",
        custAddress: sanitize(req.body.custAddress) || "استلام من المحل",
        itemName: sanitize(req.body.itemName),
        qty: sanitize(req.body.qty) || "1",
        total: sanitize(req.body.total)
    };
    data.orders.unshift(newOrder);
    writeData(data);
    res.json({ success: true, order: newOrder });
});

app.get('/api/orders', verifyAdmin, (req, res) => {
    res.json(readData().orders);
});

app.delete('/api/orders/:id', verifyAdmin, (req, res) => {
    const data = readData();
    data.orders = data.orders.filter(o => o.id != req.params.id);
    writeData(data);
    res.json({ success: true });
});

app.listen(PORT, () => console.log(`Server running securely on port ${PORT}`));

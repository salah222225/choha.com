const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const DATA_FILE = path.join(__dirname, 'posts.json');
const ADMIN_PASSWORD = "1956salah"; 

// 1. إعداد المجلدات
if (!fs.existsSync('./public/uploads')) {
    fs.mkdirSync('./public/uploads', { recursive: true });
}

// 2. إعداد التخزين (Storage) - يجب أن يكون قبل الـ Routes
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: (req, file, cb) => {
        cb(null, 'choha-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

app.use(express.json());
app.use(express.static('public'));

// --- المسارات (Routes) ---

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'views', 'index.html')));

app.get('/z3itra-admin-secure-panel', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin.html'));
});

// مسار عرض المنشور الفردي
app.get('/post/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'post.html'));
});

// جلب كل المنشورات
app.get('/api/posts', (req, res) => {
    try {
        const posts = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE)) : [];
        res.json(posts);
    } catch (err) { res.json([]); }
});

// جلب منشور واحد بـ ID (ضروري لصفحة post.html)
app.get('/api/posts/:id', (req, res) => {
    const posts = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE)) : [];
    const post = posts.find(p => p._id === req.params.id);
    if (post) res.json(post);
    else res.status(404).json({ error: "Post not found" });
});

// رفع منشور جديد
app.post('/api/upload', upload.single('image'), (req, res) => {
    try {
        if (!req.file) return res.status(400).send('No file uploaded');
        const posts = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE)) : [];
        const newPost = {
            _id: Date.now().toString(),
            imageUrl: '/uploads/' + req.file.filename,
            description: req.body.description || '',
            createdAt: new Date()
        };
        posts.unshift(newPost);
        fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2));
        res.json({ success: true });
    } catch (err) { res.status(500).send('Server Error'); }
});

// حذف منشور
app.delete('/api/posts/:id', (req, res) => {
    const clientPassword = req.headers['admin-auth'];
    if (clientPassword !== ADMIN_PASSWORD) return res.status(403).json({ error: "Forbidden" });

    try {
        let posts = JSON.parse(fs.readFileSync(DATA_FILE));
        const postIndex = posts.findIndex(p => p._id === req.params.id);
        if (postIndex !== -1) {
            const imagePath = path.join(__dirname, 'public', posts[postIndex].imageUrl);
            if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
            posts.splice(postIndex, 1);
            fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2));
            res.json({ success: true });
        } else { res.status(404).json({ error: "Not found" }); }
    } catch (err) { res.status(500).send('Error'); }
});

// تعديل السطر الأخير في server.js
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Choha Live on port ${PORT}`));
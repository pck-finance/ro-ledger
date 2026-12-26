# บัญชี RO

สมุดจดรายรับรายจ่ายจากเกมที่ใช้ร่วมกันได้หลายคน มีสรุปรายวัน ยอดรวม และยอดแต่ละคน
หน้าเว็บอยู่บน GitHub Pages ข้อมูลอยู่ใน Firebase และเปิดดูได้เฉพาะอีเมลที่อนุญาต

## ติดตั้ง

> สร้างโปรเจกต์ Firebase **ใหม่** สำหรับเว็บนี้เท่านั้น อย่าใช้โปรเจกต์ที่มีอยู่แล้ว เพราะการวางกฎในข้อ 4 จะทับกฎเดิม

1. เปิด https://console.firebase.google.com แล้วสร้างโปรเจกต์ใหม่
2. **Authentication** > Sign-in method > เปิด **Google**
   จากนั้นไปที่ Settings > Authorized domains แล้วเพิ่ม `<ชื่อผู้ใช้ GitHub>.github.io`
3. **Firestore Database** > Create database > เลือก **Production mode**
4. **Firestore Database** > Rules > วางเนื้อหาจาก `firestore.rules` แล้วกด Publish
5. **Firestore Database** > Data > สร้าง collection ชื่อ `members`
   Document ID ใส่อีเมล Google ของตัวเองเป็นตัวพิมพ์เล็กทั้งหมด แล้วเพิ่มฟิลด์ `added` (number) เป็น `1`
6. **Project settings** > Your apps > เพิ่มเว็บแอป แล้วคัดลอกค่ามาใส่ใน `firebase-config.js`

คนต่อไปเพิ่มได้จากในหน้าเว็บ ที่ "คนที่เข้าใช้ได้"

## ไฟล์

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | หน้าเว็บและรูปแบบ |
| `app.js` | การทำงานของหน้า |
| `backend.js` | เชื่อมต่อ Firebase |
| `firebase-config.js` | ค่าของโปรเจกต์ Firebase |
| `firestore.rules` | กฎว่าใครอ่านและเขียนข้อมูลได้ |

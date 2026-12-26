# บัญชี RO

สมุดจดรายรับรายจ่ายจากเกมที่ใช้ร่วมกันได้หลายคน มีสรุปรายวัน ยอดรวม และยอดแต่ละคน
หน้าเว็บและข้อมูลอยู่ใน Firebase ไม่ต้องล็อกอิน แต่ต้องเปิดด้วยลิงก์ลับ `https://<เว็บ>/#<กุญแจ>` ใครมีลิงก์นี้ก็ดู ลง แก้ และลบรายการได้

## ติดตั้ง

> สร้างโปรเจกต์ Firebase **ใหม่** สำหรับเว็บนี้เท่านั้น อย่าใช้โปรเจกต์ที่มีอยู่แล้ว เพราะการวางกฎในข้อ 4 จะทับกฎเดิม

1. เปิด https://console.firebase.google.com แล้วสร้างโปรเจกต์ใหม่
2. **Firestore Database** > Create database > เลือก **Production mode**
3. **Project settings** > Your apps > เพิ่มเว็บแอป แล้วคัดลอกค่ามาใส่ใน `firebase-config.js`
4. สุ่มกุญแจยาว 20 ถึง 60 ตัว (A-Z a-z 0-9 _ -) แล้วเอาค่า SHA-256 ของกุญแจไปแทนใน `firestore.rules` ห้ามเอาตัวกุญแจขึ้น GitHub
5. **Firestore Database** > Rules > วางเนื้อหาจาก `firestore.rules` แล้วกด Publish
6. เอา `index.html`, `app.js`, `backend.js`, `firebase-config.js` ขึ้น Firebase Hosting

## ไฟล์

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | หน้าเว็บและรูปแบบ |
| `app.js` | การทำงานของหน้า |
| `backend.js` | เชื่อมต่อ Firebase |
| `firebase-config.js` | ค่าของโปรเจกต์ Firebase |
| `firestore.rules` | กฎว่าใครอ่านและเขียนข้อมูลได้ |

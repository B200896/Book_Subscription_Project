require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const admin = require('firebase-admin');
const cron = require('node-cron');
const app = express();

app.use(express.json());

require('./config/db')();

const serviceAccount = require('./serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


app.use('/auth', require('./routes/auth'));
app.use('/books', require('./routes/books'));
app.use('/payment', require('./routes/payment'));
app.use('/subscription', require('./routes/subscription'));
app.use('/notifications', require('./routes/notification'));

const Book = require('./models/Book');
async function seedBooks() {
  if (await Book.countDocuments() === 0) {
    await Book.insertMany([
      {
        title: 'The Great Gatsby',
        image: 'https://via.placeholder.com/300x400?text=Gatsby',
        description: 'A novel about the American dream in the 1920s.'
      },
      {
        title: '1984',
        image: 'https://via.placeholder.com/300x400?text=1984',
        description: 'A dystopian novel by George Orwell.'
      },
      {
        title: 'To Kill a Mockingbird',
        image: 'https://via.placeholder.com/300x400?text=Mockingbird',
        description: 'A story of racial injustice in the Deep South.'
      },
      {
        title: 'Pride and Prejudice',
        image: 'https://via.placeholder.com/300x400?text=Pride',
        description: 'A romantic novel by Jane Austen.'
      }
    ]);
    console.log('Books seeded');
  }
}
seedBooks();


require('./cron/expiry');

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
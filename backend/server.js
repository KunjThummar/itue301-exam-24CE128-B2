// Entry point for MediSlot Express API (ITUE301 Set B)
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`MediSlot backend listening on port ${PORT}`);
});

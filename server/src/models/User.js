const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name cannot be longer than 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index; duplicates fail with MongoDB error 11000
      lowercase: true, // so A@x.com and a@x.com count as the same account
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email is not valid'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // left out of query results unless asked for with .select('+password')
    },
  },
  {
    timestamps: true,
    toJSON: {
      // select: false only covers queries. User.create() still returns the hash,
      // so it is also removed whenever a user is turned into JSON for a response.
      transform(doc, ret) {
        delete ret.password;
        return ret;
      },
    },
  }
);

// Runs after validation, so minlength checks the plain password, not the hash.
userSchema.pre('save', async function () {
  // Without this check, saving any other field would hash the hash and break login.
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// The user must be loaded with .select('+password') for this to work.
userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

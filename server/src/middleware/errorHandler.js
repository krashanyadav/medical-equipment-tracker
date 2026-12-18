// Koi route na mile to 404
const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

// Kisi bhi error ko ek hi jagah handle karo
const errorHandler = (err, req, res, next) => {
  console.error(err.message);
  const status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(status).json({ message: err.message || "Server error" });
};

module.exports = { notFound, errorHandler };

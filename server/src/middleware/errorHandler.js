// Koi route na mile to 404
const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

// Kisi bhi error ko ek hi jagah handle karo
const errorHandler = (err, req, res, next) => {
  let status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || "Server error";

  // Mongoose ki galtiyan user ko samajh aane wale message me badlo
  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors || {})[0]?.message || "Invalid data";
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid ID";
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message });
};

module.exports = { notFound, errorHandler };

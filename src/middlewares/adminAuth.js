const adminAuth = (req, res, next) => {
  if (req.user.role !== "Admin") {
    return res.status(403).send({ Error: "Only admin can perform this action" });
  }
  next();
};

module.exports = adminAuth;
const sendServerError = (res, error, context = "Server", options = {}) => {
  const { isClientError = false, fallbackMessage = "Internal server error" } = options;

  if (isClientError && error?.message) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  console.error(`[${context}]`, error);

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

module.exports = { sendServerError };

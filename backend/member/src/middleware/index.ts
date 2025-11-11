export const getErrorMessage = (err: unknown) => {
  if (err instanceof Error) {
    return err.message;
  } else if (err && typeof err === "object" && "message" in err) {
    return String(err.message);
  } else if (typeof err === "string") {
    return err;
  } else {
    return "Something went wrong!";
  }
};

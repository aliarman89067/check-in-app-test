import { ExpressApp } from "./utils/express-app";

const PORT = 6002;

const startServer = async () => {
  const expressApp = await ExpressApp();

  expressApp.listen(PORT, () => {
    console.log(`Admin server in running on port ${PORT}`);
  });
};

startServer();

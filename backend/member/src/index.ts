import "dotenv/config";
import { ExpressServer } from "./utils/express-server";

const PORT = 6003;

const startServer = async () => {
  const server = ExpressServer();
  (await server).listen(PORT, () => {
    console.log(`Member server is running on port ${PORT}`);
  });
};

startServer();

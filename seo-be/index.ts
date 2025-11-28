import cors from "cors";
import express, {
  urlencoded,
  type Application,
  type Request,
  type Response,
} from "express";
import { inngestHandler } from "./src/inngest/serve";
import RouteHandler from "./src/routes";

export const PORT = process.env.PORT! || 3001;
const app: Application = express();

app.use(express.json());
app.use(urlencoded({ extended: false }));
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://proinsurance-leonila-nonpsychically.ngrok-free.dev",
      "https://seo-fe.vercel.app",
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "Origin",
    ],
    credentials: true,
    optionsSuccessStatus: 200,
  })
);

// Routes
app.use(RouteHandler);

// Inngest webhook handler
app.use("/api/inngest", inngestHandler);

app.get("/", (req: Request, res: Response) => {
  return res.status(200).json({ message: "PASS" });
});

app.listen(PORT, () =>
  console.log(`Server is running on http://localhost:${PORT}`)
);

import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import hostelsRouter from "./hostels";
import roomsRouter from "./rooms";
import bedsRouter from "./beds";
import leadsRouter from "./leads";
import studentsRouter from "./students";
import paymentsRouter from "./payments";
import complaintsRouter from "./complaints";
import analyticsRouter from "./analytics";
import adminRouter from "./admin";
import notificationsRouter from "./notifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(hostelsRouter);
router.use(roomsRouter);
router.use(bedsRouter);
router.use(leadsRouter);
router.use(studentsRouter);
router.use(paymentsRouter);
router.use(complaintsRouter);
router.use(analyticsRouter);
router.use(adminRouter);
router.use(notificationsRouter);

export default router;

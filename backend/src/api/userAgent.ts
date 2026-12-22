import axios from "axios";
import { SAGE_BACKEND_USER_AGENT } from "../../../common/src/backend/BackendConstants";

axios.defaults.headers.common["User-Agent"] = SAGE_BACKEND_USER_AGENT;

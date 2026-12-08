import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { DemoManifestProvider } from "./context/DemoManifestContext";
import { DemoGuideProvider } from "./context/DemoGuideContext";
import { Layout } from "./components/Layout";
import { RequireAuth } from "./components/RequireAuth";
const Login = lazy(() => import("./pages/Login").then((module) => ({ default: module.Login })));
const Dashboard = lazy(() => import("./pages/Dashboard").then((module) => ({ default: module.Dashboard })));
const Vehicles = lazy(() => import("./pages/Vehicles").then((module) => ({ default: module.Vehicles })));
const VehicleDetail = lazy(() => import("./pages/VehicleDetail").then((module) => ({ default: module.VehicleDetail })));
const Bookings = lazy(() => import("./pages/Bookings").then((module) => ({ default: module.Bookings })));
const BookingDetail = lazy(() => import("./pages/BookingDetail").then((module) => ({ default: module.BookingDetail })));
const BookingCreate = lazy(() => import("./pages/BookingCreate").then((module) => ({ default: module.BookingCreate })));
const DataQuality = lazy(() => import("./pages/DataQuality").then((module) => ({ default: module.DataQuality })));
const DataQualityIssueDetail = lazy(() => import("./pages/DataQualityIssueDetail").then((module) => ({ default: module.DataQualityIssueDetail })));
const Automation = lazy(() => import("./pages/Automation").then((module) => ({ default: module.Automation })));
const Knowledge = lazy(() => import("./pages/Knowledge").then((module) => ({ default: module.Knowledge })));
const Audit = lazy(() => import("./pages/Audit").then((module) => ({ default: module.Audit })));
const AboutDemo = lazy(() => import("./pages/AboutDemo").then((module) => ({ default: module.AboutDemo })));
const Scenarios = lazy(() => import("./pages/Scenarios").then((module) => ({ default: module.Scenarios })));
const Users = lazy(() => import("./pages/Users").then((module) => ({ default: module.Users })));
const Privacy = lazy(() => import("./pages/Privacy").then((module) => ({ default: module.Privacy })));
const Highlights = lazy(() => import("./pages/Highlights").then((module) => ({ default: module.Highlights })));

function deferredPage(element: ReactNode) {
  return <Suspense fallback={<div className="route-loading" role="status" aria-label="Loading"><div className="route-skeleton"><span /><span /><span /></div></div>}>{element}</Suspense>;
}

export function App() {
  return (
    <DemoManifestProvider>
      <AuthProvider>
        <DemoGuideProvider>
          <Routes>
            <Route path="/login" element={deferredPage(<Login />)} />
            <Route
              element={
                <RequireAuth>
                  <Layout />
                </RequireAuth>
              }
            >
              <Route path="/dashboard" element={deferredPage(<Dashboard />)} />
              <Route path="/vehicles" element={deferredPage(<Vehicles />)} />
              <Route path="/vehicles/:publicRef" element={deferredPage(<VehicleDetail />)} />
              <Route path="/bookings" element={deferredPage(<Bookings />)} />
              <Route path="/bookings/new" element={deferredPage(<BookingCreate />)} />
              <Route path="/bookings/:publicRef" element={deferredPage(<BookingDetail />)} />
              <Route path="/data-quality" element={deferredPage(<DataQuality />)} />
              <Route path="/data-quality/:publicRef" element={deferredPage(<DataQualityIssueDetail />)} />
              <Route path="/automation" element={deferredPage(<Automation />)} />
              <Route path="/knowledge" element={deferredPage(<Knowledge />)} />
              <Route path="/audit" element={deferredPage(<Audit />)} />
              <Route path="/users" element={deferredPage(<Users />)} />
              <Route path="/privacy" element={deferredPage(<Privacy />)} />
              <Route path="/about" element={deferredPage(<AboutDemo />)} />
              <Route path="/scenarios" element={deferredPage(<Scenarios />)} />
              <Route path="/highlights" element={deferredPage(<Highlights />)} />
            </Route>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </DemoGuideProvider>
      </AuthProvider>
    </DemoManifestProvider>
  );
}

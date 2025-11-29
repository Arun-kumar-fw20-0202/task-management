'use client';

import AdminDashboard from "@/components/dashboard/admin-dashboard";
import EmployeeDashboard from "@/components/dashboard/employee-dashboard";
import { useSelector } from "react-redux";

export default function Home() {
  const userData = useSelector((state: any) => state.auth.user?.data);
  const activerole = userData?.activerole;
  
  return activerole == 'employee' ? <EmployeeDashboard /> : <AdminDashboard />
}

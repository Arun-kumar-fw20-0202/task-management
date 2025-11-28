import {
   Home,
   Settings,
   Inbox,
   Calendar,
   FileText,
   TrendingUp,
   Users,
   ListChecks,
   Blocks,
} from "lucide-react";

export function getMenuList(role) {
   const PATHS = {
      DASHBOARD: "/",
      WEBSITE: "#",
   };

   const ROLES = {
      SUPERADMIN: "superadmin",
      ADMIN: "admin",
      USER: "employee",
   };

   const isVisibleForRole = (roles, role) => roles.includes(role);

   const menuList = [
      {
         title: "Dashboard",
         url: "/",
         icon: Home,
         menues: [],
         visible: isVisibleForRole([ROLES.ADMIN, ROLES.USER, ROLES.SUPERADMIN], role),
         isBeta: false,
         isComingsoon: false,
      },
      {
         title: "Categories",
         url: "/categories",
         icon: Blocks,
         menues: [],
         visible: isVisibleForRole([ROLES.SUPERADMIN], role),
         isBeta: false,
         isComingsoon: false,
      },
      {
         title: role == ROLES.SUPERADMIN ? "Admins" : "Employees",
         url: "/admins",
         icon: Users,
         menues: [],
         visible: isVisibleForRole([ROLES.SUPERADMIN, ROLES.ADMIN], role),
         isBeta: false,
         isComingsoon: false,
      },

      {
         title: role == ROLES.SUPERADMIN || ROLES?.ADMIN ? "All Tasks" : "My Tasks",
         url: "/task",
         icon: ListChecks ,
         menues: [],
         visible: isVisibleForRole([ROLES.ADMIN, ROLES.USER, ROLES.SUPERADMIN], role),
         isBeta: false,
         isComingsoon: false,
      },
      {
         title: "Reports",
         url: "#",
         icon: FileText,
         menues: [
            {
               name: "Daily Reports",
               path: "/reports/daily",
               icon: Calendar,
            },
            {
               name: "Generate Report",
               path: "/reports/generate",
               icon: TrendingUp,
            },
            {
               name: "All Reports",
               path: "/reports/list",
               icon: Inbox,
            },
         ],
         visible: false, // isVisibleForRole([ROLES.ADMIN, ROLES.USER, ROLES.SUPERADMIN], role),
         isBeta: false,
         isComingsoon: false,
      },
      {
         title: "Settings",
         url: "/setting",
         icon: Settings,
         menues: [],
         visible: isVisibleForRole([ROLES.USER, ROLES.ADMIN, ROLES.SUPERADMIN], role),
         isBeta: false,
         isComingsoon: false,
      },
   ];

   return menuList?.filter((item) => item.visible);
}
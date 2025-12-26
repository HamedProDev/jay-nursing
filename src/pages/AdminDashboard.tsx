import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Heart,
  Users,
  BookOpen,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
  Shield,
  MessageSquare,
  TrendingUp,
  UserPlus,
  GraduationCap,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Profile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

interface UserRole {
  user_id: string;
  role: string;
}

interface DashboardStats {
  totalUsers: number;
  totalStudents: number;
  totalInstructors: number;
  newUsersThisMonth: number;
}

const AdminDashboard = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalStudents: 0,
    totalInstructors: 0,
    newUsersThisMonth: 0,
  });
  const [loading, setLoading] = useState(true);

  const { user, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!isAdmin) {
      navigate("/");
      return;
    }
    fetchData();
  }, [isAdmin, navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;
      setProfiles(profilesData || []);

      // Fetch all roles
      const { data: rolesData, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id, role");

      if (rolesError) throw rolesError;
      setUserRoles(rolesData || []);

      // Calculate stats
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const totalUsers = profilesData?.length || 0;
      const totalStudents = rolesData?.filter((r) => r.role === "student").length || 0;
      const totalInstructors = rolesData?.filter((r) => r.role === "instructor").length || 0;
      const newUsersThisMonth =
        profilesData?.filter((p) => new Date(p.created_at) >= startOfMonth).length || 0;

      setStats({
        totalUsers,
        totalStudents,
        totalInstructors,
        newUsersThisMonth,
      });
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getUserRoles = (userId: string) => {
    return userRoles.filter((r) => r.user_id === userId).map((r) => r.role);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const menuItems = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "users", label: "Users", icon: Users },
    { id: "courses", label: "Courses", icon: BookOpen },
    { id: "messages", label: "Messages", icon: MessageSquare },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-card shadow-card transition-all duration-300 ${
          isSidebarOpen ? "w-64" : "w-20"
        } lg:relative`}
      >
        {/* Logo */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-lg font-bold text-primary">
            <Heart className="w-7 h-7 text-primary-light flex-shrink-0" />
            {isSidebarOpen && <span>Jay Nursing</span>}
          </a>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-lg hover:bg-accent text-muted-foreground"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Admin Badge */}
        <div className={`p-4 ${isSidebarOpen ? "" : "flex justify-center"}`}>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary">
            <Shield className="w-4 h-4 flex-shrink-0" />
            {isSidebarOpen && <span className="text-sm font-medium">Admin Panel</span>}
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${
                activeTab === item.id
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent text-muted-foreground hover:text-foreground"
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {isSidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        {/* Bottom Actions */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border space-y-2">
          <Button
            variant="ghost"
            className={`w-full justify-start gap-3 ${!isSidebarOpen && "justify-center"}`}
            onClick={() => navigate("/")}
          >
            <Home className="w-5 h-5 flex-shrink-0" />
            {isSidebarOpen && <span>Back to Site</span>}
          </Button>
          <Button
            variant="ghost"
            className={`w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10 ${
              !isSidebarOpen && "justify-center"
            }`}
            onClick={handleSignOut}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {isSidebarOpen && <span>Sign Out</span>}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            {activeTab === "overview" && "Dashboard Overview"}
            {activeTab === "users" && "User Management"}
            {activeTab === "courses" && "Course Management"}
            {activeTab === "messages" && "Messages"}
            {activeTab === "settings" && "Settings"}
          </h1>
          <p className="text-muted-foreground mt-1">
            Welcome back, {user?.email}
          </p>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === "overview" && (
              <div className="space-y-8">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-card rounded-xl p-6 shadow-card">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Users</p>
                        <p className="text-2xl font-bold text-foreground">{stats.totalUsers}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-card rounded-xl p-6 shadow-card">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center">
                        <GraduationCap className="w-6 h-6 text-success" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Students</p>
                        <p className="text-2xl font-bold text-foreground">{stats.totalStudents}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-card rounded-xl p-6 shadow-card">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                        <BookOpen className="w-6 h-6 text-secondary-foreground" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Instructors</p>
                        <p className="text-2xl font-bold text-foreground">{stats.totalInstructors}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-card rounded-xl p-6 shadow-card">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center">
                        <UserPlus className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">New This Month</p>
                        <p className="text-2xl font-bold text-foreground">{stats.newUsersThisMonth}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-card rounded-xl p-6 shadow-card">
                  <h2 className="text-xl font-semibold text-foreground mb-4">Recent Users</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">User</th>
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Email</th>
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Roles</th>
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Joined</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profiles.slice(0, 5).map((profile) => (
                          <tr key={profile.id} className="border-b border-border/50">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full gradient-hero flex items-center justify-center text-primary-foreground font-medium">
                                  {(profile.full_name || profile.email).charAt(0).toUpperCase()}
                                </div>
                                <span className="font-medium text-foreground">
                                  {profile.full_name || "No name"}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">{profile.email}</td>
                            <td className="py-3 px-4">
                              <div className="flex gap-1">
                                {getUserRoles(profile.user_id).map((role) => (
                                  <span
                                    key={role}
                                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                                      role === "admin"
                                        ? "bg-primary/10 text-primary"
                                        : role === "instructor"
                                        ? "bg-secondary text-secondary-foreground"
                                        : "bg-accent text-accent-foreground"
                                    }`}
                                  >
                                    {role}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">
                              {new Date(profile.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Users Tab */}
            {activeTab === "users" && (
              <div className="bg-card rounded-xl p-6 shadow-card">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-foreground">All Users</h2>
                  <p className="text-muted-foreground">{profiles.length} total users</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">User</th>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">Email</th>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">Roles</th>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profiles.map((profile) => (
                        <tr key={profile.id} className="border-b border-border/50 hover:bg-accent/50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full gradient-hero flex items-center justify-center text-primary-foreground font-medium">
                                {(profile.full_name || profile.email).charAt(0).toUpperCase()}
                              </div>
                              <span className="font-medium text-foreground">
                                {profile.full_name || "No name"}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground">{profile.email}</td>
                          <td className="py-3 px-4">
                            <div className="flex gap-1 flex-wrap">
                              {getUserRoles(profile.user_id).map((role) => (
                                <span
                                  key={role}
                                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    role === "admin"
                                      ? "bg-primary/10 text-primary"
                                      : role === "instructor"
                                      ? "bg-secondary text-secondary-foreground"
                                      : "bg-accent text-accent-foreground"
                                  }`}
                                >
                                  {role}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground">
                            {new Date(profile.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Courses Tab */}
            {activeTab === "courses" && (
              <div className="bg-card rounded-xl p-6 shadow-card">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-foreground">Course Management</h2>
                  <Button>
                    <BookOpen className="w-4 h-4 mr-2" />
                    Add Course
                  </Button>
                </div>
                <div className="text-center py-12 text-muted-foreground">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Course management coming soon.</p>
                  <p className="text-sm">Create and manage nursing courses here.</p>
                </div>
              </div>
            )}

            {/* Messages Tab */}
            {activeTab === "messages" && (
              <div className="bg-card rounded-xl p-6 shadow-card">
                <h2 className="text-xl font-semibold text-foreground mb-6">Messages</h2>
                <div className="text-center py-12 text-muted-foreground">
                  <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Message moderation coming soon.</p>
                  <p className="text-sm">Monitor and manage community messages here.</p>
                </div>
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === "settings" && (
              <div className="bg-card rounded-xl p-6 shadow-card">
                <h2 className="text-xl font-semibold text-foreground mb-6">Settings</h2>
                <div className="text-center py-12 text-muted-foreground">
                  <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Platform settings coming soon.</p>
                  <p className="text-sm">Configure platform settings here.</p>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;

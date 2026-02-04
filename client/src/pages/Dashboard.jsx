// Dashboard.jsx
import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import Loader from "../components/Loader.jsx";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardActions,
  TextField,
  Typography,
  Snackbar,
  Alert
} from "@mui/material";

export default function Dashboard() {
  const { user, logout } = useContext(AuthContext);
  const [roomCode, setRoomCode] = useState("");
  const [title, setTitle] = useState("");
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "info" });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRooms = async () => {
      if (user?.role === "host") {
        setLoading(true);
        try {
          const { data } = await api.get("/rooms/my");
          setRooms(data.rooms);
        } catch (err) {
          showSnackbar(err.response?.data?.error || "Failed to fetch rooms", "error");
        } finally {
          setLoading(false);
        }
      }
    };
    fetchRooms();
  }, [user]);

  const showSnackbar = (message, severity = "info") => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleCreateRoom = async () => {
    if (!title.trim()) {
      showSnackbar("Please enter a room title", "warning");
      return;
    }
    try {
      const response = await api.post("/rooms", { title });
      showSnackbar("Room created successfully!", "success");
      console.log("Room created response:", response);
      setTitle(""); // Clear input
      navigate(`/meeting/${response.room.code}`);
    } catch (err) {
      console.error("Create room error:", err);
      const errorMsg = err.response?.data?.error || err.response?.data?.details || "Failed to create room";
      showSnackbar(errorMsg, "error");
    }
  };

  const handleJoinRoom = async () => {
    try {
      const response = await api.post(`/rooms/${roomCode}/join`);
      showSnackbar("Joined room successfully!", "success");
      navigate(`/meeting/${response.room.code}`);
    } catch (err) {
      showSnackbar(err.response?.data?.error || "Room not found or locked", "error");
    }
  };

  const handleDeleteRoom = async (id) => {
    try {
      await api.delete(`/rooms/${id}`);
      setRooms(rooms.filter((room) => room._id !== id));
      showSnackbar("Room deleted successfully!", "success");
    } catch (err) {
      showSnackbar(err.response?.data?.error || "Failed to delete room", "error");
    }
  };

  const handleToggleLock = async (id) => {
    try {
      const { data } = await api.patch(`/rooms/${id}/lock`);
      setRooms(rooms.map((room) => (room._id === id ? data.room : room)));
      showSnackbar(data.room.isLocked ? "Room locked" : "Room unlocked", "info");
    } catch (err) {
      showSnackbar(err.response?.data?.error || "Failed to toggle lock", "error");
    }
  };

  return (
    <Box sx={{ maxWidth: 600, margin: "auto", marginTop: "5rem" }}>
      <Typography variant="h4" gutterBottom>
        Welcome, {user?.name}
      </Typography>

      {/* Host-only: Create Room Card */}
      {user?.role === "host" && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6">Create a Room</Typography>
            <TextField
              label="Room Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              fullWidth
              margin="normal"
            />
          </CardContent>
          <CardActions>
            <Button variant="contained" color="primary" onClick={handleCreateRoom}>
              Create Room
            </Button>
          </CardActions>
        </Card>
      )}

      {/* Join Room Card */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6">Join a Room</Typography>
          <TextField
            label="Enter Room Code"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
            fullWidth
            margin="normal"
          />
        </CardContent>
        <CardActions>
          <Button variant="contained" color="secondary" onClick={handleJoinRoom}>
            Join Room
          </Button>
        </CardActions>
      </Card>

      {/* Host-only: My Rooms Card */}
      {user?.role === "host" && (
        loading ? (
          <Loader message="Fetching your rooms..." />
        ) : (
          <Card variant="outlined" sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6">My Rooms</Typography>
            {rooms.length === 0 ? (
              <Typography color="text.secondary">No rooms yet</Typography>
            ) : (
              rooms.map((room) => (
                <Box
                  key={room._id}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mt: 2
                  }}
                >
                  <Typography>
                    {room.title} ({room.code}) {room.isLocked ? "🔒" : "🔓"}
                  </Typography>
                  <Box>
                    <Button
                      size="small"
                      onClick={() => navigate(`/meeting/${room.code}`)}
                      sx={{ mr: 1 }}
                    >
                      Join
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleDeleteRoom(room._id)}
                      sx={{ mr: 1 }}
                    >
                      Delete
                    </Button>
                    <Button size="small" onClick={() => handleToggleLock(room._id)}>
                      {room.isLocked ? "Unlock" : "Lock"}
                    </Button>
                  </Box>
                </Box>
              ))
            )}
            </CardContent>
          </Card>
        )
      )}

      {/* Logout Card */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6">Account</Typography>
        </CardContent>
        <CardActions>
          <Button variant="outlined" color="error" onClick={logout}>
            Logout
          </Button>
        </CardActions>
      </Card>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
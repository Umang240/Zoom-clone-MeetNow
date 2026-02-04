import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { TextField, Button, Card, CardContent, Typography } from "@mui/material";
import { LoginValidation } from "../utils/validations.js";
import image1 from "../images/VD_CS.jpg";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const result = await login(form.email, form.password);
      const errors = LoginValidation(form);
      setErrors(errors);

      if (Object.keys(errors).length > 0) return;

      if (result.error) {
        alert(result.error);
        return;
      }
      navigate("/dashboard");
    } catch (err) {
      console.error("Login error:", err);
      alert("Login failed");
    }
  };

  return (
    <div style={{ maxWidth: 400,
     margin: "auto",
      marginTop: "5rem",
      backgroundImage: `url(${image1})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      padding: "20px",
      borderRadius: "8px" }}>
      <Card>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            Login to MeetNow
          </Typography>
          <form onSubmit={handleSubmit}>
            <TextField
              label="Email"
              name="email"
              value={form.email}
              onChange={handleChange}
              fullWidth
              margin="normal"
              error={Boolean(errors.email)}
              helperText={errors.email}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              fullWidth
              margin="normal"
              error={Boolean(errors.password)}
              helperText={errors.password}
            />
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              style={{ marginTop: "1rem" }}
            >
              Login
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
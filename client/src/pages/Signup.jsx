import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { TextField, Button, Card, CardContent, Typography, FormControl, InputLabel, Select, MenuItem } from "@mui/material";
import { SignupValidation } from "../utils/validations.js";
import image1 from "../images/VD_CS.jpg";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", role: "participant" });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const result = await signup(form.name, form.email, form.password, form.role);
      const errors = SignupValidation(form);
      setErrors(errors);

      if (Object.keys(errors).length > 0) return; // stop if validation fails

      if (result.error) {
        alert(result.error);
        return;
      }
      // Redirect to dashboard
      navigate("/dashboard");
    } 
    catch (err) {
      console.error("Signup error:", err);
      alert("Signup failed");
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
       borderRadius: "8px"
        }}>
      <Card>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            Create Account
          </Typography>
          <form onSubmit={handleSubmit}>
            <TextField
              label="Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              fullWidth
              margin="normal"
              error={Boolean(errors.name)}
              helperText={errors.name}
            />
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
            <FormControl fullWidth margin="normal">
              <InputLabel>Role</InputLabel>
              <Select
                name="role"
                value={form.role}
                onChange={handleChange}
                label="Role"
              >
                <MenuItem value="participant">Participant</MenuItem>
                <MenuItem value="host">Host</MenuItem>
              </Select>
            </FormControl>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              style={{ marginTop: "1rem" }}
            >
              Sign Up
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
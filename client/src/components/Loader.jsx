import { CircularProgress, Box, Typography } from "@mui/material";

export default function Loader({ message = "Loading..." }) {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      height="100vh"
    >
      <CircularProgress />
      <Typography variant="subtitle1" style={{ marginTop: "1rem" }}>
        {message}
      </Typography>
    </Box>
  );
}
// components/LocalVideo.jsx
import { Typography, Box } from "@mui/material";

export default function LocalVideo({ stream }) {
  if (!stream) return null;

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="subtitle1">You</Typography>
      <video
        autoPlay
        playsInline
        muted
        ref={(video) => {
          if (video && stream) video.srcObject = stream;
        }}
        style={{ width: "100%", borderRadius: "8px", backgroundColor: "#000" }}
      />
    </Box>
  );
}
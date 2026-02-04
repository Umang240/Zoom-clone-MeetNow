// components/RemoteVideoGrid.jsx
import { Typography, Box } from "@mui/material";

export default function RemoteVideoGrid({ remoteStreams }) {
  if (!remoteStreams || Object.entries(remoteStreams).length === 0) return null;

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h6">Participants</Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 2,
        }}
      >
        {Object.entries(remoteStreams).map(([id, stream]) => (
          <Box key={id}>
            <video
              autoPlay
              playsInline
              ref={(video) => {
                if (video && stream) video.srcObject = stream;
              }}
              style={{ width: "100%", borderRadius: "8px", backgroundColor: "#000" }}
            />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
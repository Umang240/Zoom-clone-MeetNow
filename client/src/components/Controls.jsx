// components/Controls.jsx
import { Button, Alert, Box } from "@mui/material";

export default function Controls({ localStream,
  startLocalStream,
  startCall,
  endCall,
  toggleAudio,
  toggleVideo,
  audioEnabled,
  videoEnabled
 }) {
  return (
    <>
      <Button
        variant="contained"
        color="primary"
        sx={{ mt: 2, mr: 2 }}
        onClick={startLocalStream}
        disabled={!!localStream}
      >
        {localStream ? "Camera Started" : "Start Camera"}
      </Button>

      {localStream && (
        <>
          <Button
            variant="contained"
            color="success"
            sx={{ mt: 2, mr: 2 }}
            onClick={startCall}
          >
             Initiate Call
          </Button>
          <Button
            variant="contained"
            color="error"
            sx={{ mt: 2, mr: 2 }}
            onClick={endCall}
          >
            End Call
          </Button>

          {/* New Controls */}
          <Button
            variant="outlined"
            sx={{ mt: 2, mr: 2 }}
            onClick={toggleAudio}
          >
            {audioEnabled ? "Mute" : "Unmute"}
          </Button>
          <Button
            variant="outlined"
            sx={{ mt: 2 }}
            onClick={toggleVideo}
          >
            {videoEnabled ? "Turn Camera Off" : "Turn Camera On"}
          </Button>
        </>
      )}
    </>
  );
}
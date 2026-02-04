import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../services/api.js";
import { AuthContext } from "../context/AuthContext.jsx";
import { Typography, Card, CardContent, Box, CircularProgress, Alert } from "@mui/material";
import { useWebRTC} from '../hooks/useWebRTC.js';
import socket from "../services/signaling.js";
import LocalVideo from "../components/LocalVideo.jsx";
import RemoteVideoGrid from "../components/RemoteVideoGrid.jsx";
import Controls from "../components/Controls.jsx";

export default function MeetingHome() {
  const { code } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [callStatus, setCallStatus] = useState(null);
  const [mediaError, setMediaError] = useState(null);

  const {
    localStream,
    remoteStreams,
    startLocalStream,
    stopLocalStream,
    createPeerConnection,
    closePeerConnection,
    peerConnectionsRef
  } = useWebRTC(code, user);

  // Listen for signaling events to update UI status
  useEffect(() => {
    const handleOffer = ({ participantId }) => {
      setCallStatus(`Received offer from ${participantId}`);
      setTimeout(() => setCallStatus(null), 5000);
    };

    const handleAnswer = ({ participantId }) => {
      setCallStatus(`Received answer from ${participantId}`);
      setTimeout(() => setCallStatus(null), 5000);
    };

    const handleIce = ({ participantId }) => {
      setCallStatus(`ICE candidate from ${participantId}`);
      setTimeout(() => setCallStatus(null), 3000);
    };

    socket.on("offer", handleOffer);
    socket.on("answer", handleAnswer);
    socket.on("ice-candidate", handleIce);

    return () => {
      socket.off("offer", handleOffer);
      socket.off("answer", handleAnswer);
      socket.off("ice-candidate", handleIce);
    };
  }, []);

  // Fetch room details and join
  useEffect(() => {
    const initRoom = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch room details
        const response = await api.get(`/rooms/${code}`);
        setRoom(response.room);
        setParticipants(response.room.participants || []);
        
        // Join the room
        const joinResponse = await api.post(`/rooms/${code}/join`);
        setParticipants(joinResponse.room.participants || []);
      } catch (err) {
        console.error("Failed to initialize meeting:", err);
        setError(err.response?.data?.error || "Failed to join meeting");
      } finally {
        setLoading(false);
      }
    };
    
    initRoom();
  }, [code]);

  // Listen for participant updates from socket
  useEffect(() => {
    const handleParticipantJoined = (participant) => {
      setParticipants(prev => {
        if (!prev.some(p => p._id === participant._id)) {
          return [...prev, participant];
        }
        return prev;
      });
    };

    const handleParticipantLeft = (participantId) => {
      setParticipants(prev => prev.filter(p => p._id !== participantId));
      closePeerConnection(participantId);
    };

    socket.on("participant-joined", handleParticipantJoined);
    socket.on("participant-left", handleParticipantLeft);

    return () => {
      socket.off("participant-joined", handleParticipantJoined);
      socket.off("participant-left", handleParticipantLeft);
    };
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", marginTop: "5rem" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !room) {
    return (
      <Box sx={{ maxWidth: 900, margin: "auto", marginTop: "3rem" }}>
        <Alert severity="error">
          {error || "Failed to load meeting"}
        </Alert>
      </Box>
    );
  }

  const startCall = async () => {
    try {
      // Use returned stream to avoid relying on stale `localStream` state
      const stream = localStream || await startLocalStream();
      setMediaError(null);

      if (!stream) {
        console.warn("Failed to get local stream for call");
        setMediaError("Failed to start camera");
        setCallStatus("Failed to start camera");
        setTimeout(() => setCallStatus(null), 3000);
        return;
      }

      if (participants.length > 0) {
        for (const p of participants) {
          if (p._id === user._id) continue; // Skip self

          // Ensure peer connection exists and pass the fresh stream
          let pc = peerConnectionsRef.current[p._id];
          if (!pc) {
            pc = createPeerConnection(p._id, stream);
          }

          // Create and send offer
          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            console.log("Sending offer to", p._id);
            socket.emit("offer", { roomCode: code, offer, participantId: p._id, senderId: user._id });
            setCallStatus(`Offer sent to ${p._id}`);
          } catch (err) {
            console.error("Error creating offer:", err);
            setCallStatus(`Failed to send offer to ${p._id}`);
          }

          // Clear status after a short delay
          setTimeout(() => setCallStatus(null), 5000);
        }
      } else {
        console.warn("No other participants available for call");
        setCallStatus("No participants to call");
        setTimeout(() => setCallStatus(null), 3000);
      }
    } catch (err) {
      console.error("Failed to start call:", err);
      setMediaError(err?.message || "Failed to access camera");
      setCallStatus("Failed to start camera");
      setTimeout(() => setCallStatus(null), 3000);
    }
  };

  const endCall = () => {
    Object.keys(peerConnectionsRef.current).forEach(participantId => closePeerConnection(participantId));
    stopLocalStream();
    // Notify others that we left the room
    socket.emit("leave_room", { roomCode: code, user });
  };

  return (
    <Box sx={{ maxWidth: 900, margin: "auto", marginTop: "3rem", marginBottom: "3rem" }}>
      {mediaError && (
     <Box sx={{ mt: 2 }}>
    <Alert severity="error">{mediaError}</Alert>
     </Box>
      )}
      <Card>
        <CardContent>
          <Box sx={{ marginBottom: "1rem" }}>
            <Typography variant="h4">{room.title}</Typography>
            <Typography variant="subtitle1" color="textSecondary">
              Room Code: {room.code}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Participants: {participants.length}
            </Typography>
          </Box>

          <Controls
            localStream={localStream}
            startLocalStream={startLocalStream}
            startCall={startCall}
            endCall={endCall}
          />

          <LocalVideo stream={localStream} />
          <RemoteVideoGrid remoteStreams={remoteStreams} />
        </CardContent>
      </Card>
    </Box>
  );
}
// hooks/useWebRTC.js
// hooks/useWebRTC.js
import { useState, useRef, useEffect } from "react";
import socket from "../services/signaling.js";
import { createPeerConnection } from "../services/webrtc.js";

export const useWebRTC = (roomCode, user) => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [participants, setParticipants] = useState([]);
  const [mediaError, setMediaError] = useState(null);

  const peerConnectionsRef = useRef({});
  const localStreamRef = useRef(null);

  // Start local camera/mic
  const startLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setLocalStream(stream);
      localStreamRef.current = stream;
      setMediaError(null); // clear any previous error
      return stream;
    } catch (err) {
      console.error("Failed to access camera/mic:", err);
      setMediaError("Camera/mic access was denied. Please allow permissions in your browser.");
    }
  };

  const stopLocalStream = () => {
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;
    setLocalStream(null);
  };

  // Create peer connection for a participant
  const ensurePeerConnection = (participantId, localStream) => {
    let pc = peerConnectionsRef.current[participantId];
    if (!pc) {
      pc = createPeerConnection(socket, roomCode, participantId, localStream, (stream, id) => {
        setRemoteStreams(prev => ({ ...prev, [id]: stream }));
      });
      peerConnectionsRef.current[participantId] = pc;
    }
    return pc;
  };

  const closePeerConnection = (participantId) => {
    const pc = peerConnectionsRef.current[participantId];
    if (pc) {
      pc.close();
      delete peerConnectionsRef.current[participantId];
      setRemoteStreams(prev => {
        const updated = { ...prev };
        delete updated[participantId];
        return updated;
      });
    }
  };

  // Socket listeners
  useEffect(() => {
    socket.emit("join_room", { roomCode, user });

    socket.on("participant_joined", (data) => {
      // Normalize participant ID to _id for consistency
      setParticipants(prev => {
        if (!prev.some(p => p._id === data.user._id)) {
          return [...prev, { _id: data.user._id, ...data.user }];
        }
        return prev;
      });
    });

    socket.on("participant_left", (data) => {
      closePeerConnection(data._id);
      setParticipants(prev => prev.filter(p => p._id !== data._id));
    });

    socket.on("offer", async ({ offer, participantId }) => {
      try {
        const stream = localStreamRef.current || await startLocalStream();
        const pc = ensurePeerConnection(participantId, stream);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("answer", { roomCode, answer, participantId });
      } catch (err) {
        console.error("Error handling offer:", err);
      }
    });

    socket.on("answer", async ({ answer, participantId }) => {
      try {
        const pc = peerConnectionsRef.current[participantId];
        if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (err) {
        console.error("Error handling answer:", err);
      }
    });

    socket.on("ice-candidate", async ({ candidate, participantId }) => {
      try {
        const pc = peerConnectionsRef.current[participantId];
        if (pc) await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("Error adding ICE candidate:", err);
      }
    });

    return () => {
      socket.emit("leave_room", { roomCode, user });
      socket.off("participant_joined");
      socket.off("participant_left");
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
    };
  }, [roomCode, user]);

  // Initiate call
  const startCall = async () => {
    if (!localStreamRef.current) {
      await startLocalStream();
    }

    if (participants.length > 0) {
      for (const p of participants) {
        if (p._id === user._id) continue; // skip self
        const pc = ensurePeerConnection(p._id, localStreamRef.current);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit("offer", { roomCode, offer, participantId: p._id, senderId: user._id });
        } catch (err) {
          console.error("Error creating offer:", err);
        }
      }
    }
  };

  const endCall = () => {
    Object.keys(peerConnectionsRef.current).forEach(closePeerConnection);
    stopLocalStream();
    setMediaError(null); // reset error state
  };

  return {
    localStream,
    remoteStreams,
    participants,
    startLocalStream,
    stopLocalStream,
    startCall,
    endCall,
    peerConnectionsRef,
    mediaError
  };
};
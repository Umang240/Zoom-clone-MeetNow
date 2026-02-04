// hooks/useWebRTC.js
import { useState, useRef, useEffect } from "react";
import socket from "../services/signaling.js";

const RTC_CONFIG = {
  iceServers: [
    { urls: ["stun:stun.l.google.com:19302"] },
    { urls: ["stun:stun1.l.google.com:19302"] },
    { urls: ["stun:stun2.l.google.com:19302"] },
  ],
};

export const useWebRTC = (code, user) => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const peerConnectionsRef = useRef({});
  const localStreamRef = useRef(null);
  const iceCandidatesRef = useRef({});
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);

  const toggleAudio = () => {
  if (localStreamRef.current) {
    localStreamRef.current.getAudioTracks().forEach(track => {
      track.enabled = !track.enabled;
      setAudioEnabled(track.enabled);
    });
  }
};

const toggleVideo = () => {
  if (localStreamRef.current) {
    localStreamRef.current.getVideoTracks().forEach(track => {
      track.enabled = !track.enabled;
      setVideoEnabled(track.enabled);
    });
  }
};

  const startLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setLocalStream(stream);
      localStreamRef.current = stream;
      return stream;
    } catch (err) {
      console.error("Failed to get local stream:", err);
      throw err;
    }
  };

  const stopLocalStream = () => {
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;
    setLocalStream(null);
  };

  const createPeerConnection = (participantId, stream) => {
    try {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      
      // Add local tracks
      if (stream) {
        stream.getTracks().forEach(track => {
          pc.addTrack(track, stream);
        });
      }

      // Handle remote tracks
      pc.ontrack = (event) => {
        console.log("Remote track received from", participantId, event.streams);
        if (event.streams && event.streams.length > 0) {
          setRemoteStreams(prev => {
            const updated = { ...prev, [participantId]: event.streams[0] };
            console.log("Updated remote streams:", updated);
            return updated;
          });
        }
      };

      // Send ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          console.log("ICE candidate generated for", participantId);
          socket.emit("ice-candidate", { 
            roomCode: code, 
            candidate: event.candidate, 
            participantId,
            senderId: user._id
          });
        }
      };

      // Log connection state changes
      pc.onconnectionstatechange = () => {
        console.log(`Connection state with ${participantId}:`, pc.connectionState);
      };

      pc.oniceconnectionstatechange = () => {
        console.log(`ICE connection state with ${participantId}:`, pc.iceConnectionState);
      };

      peerConnectionsRef.current[participantId] = pc;
      iceCandidatesRef.current[participantId] = [];
      
      return pc;
    } catch (err) {
      console.error("Failed to create peer connection:", err);
      throw err;
    }
  };

  const closePeerConnection = (participantId) => {
    const pc = peerConnectionsRef.current[participantId];
    if (pc) {
      pc.close();
      delete peerConnectionsRef.current[participantId];
      delete iceCandidatesRef.current[participantId];
      setRemoteStreams(prev => {
        const updated = { ...prev };
        delete updated[participantId];
        return updated;
      });
    }
  };

  // Socket listeners
  useEffect(() => {
    if (!user || !code) return;

    socket.emit("join_room", { roomCode: code, user });
    console.log("Joined room:", code);

    socket.on("offer", async ({ offer, participantId }) => {
      try {
        console.log("Received offer from", participantId);
        const stream = localStreamRef.current || await startLocalStream();
        
        let pc = peerConnectionsRef.current[participantId];
        if (!pc) {
          pc = createPeerConnection(participantId, stream);
        }

        // Set remote description
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        console.log("Set remote description for", participantId);

        // Add any pending ICE candidates
        if (iceCandidatesRef.current[participantId]) {
          for (const candidate of iceCandidatesRef.current[participantId]) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (err) {
              console.error("Failed to add ICE candidate:", err);
            }
          }
          iceCandidatesRef.current[participantId] = [];
        }

        // Create and send answer
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        console.log("Sending answer to", participantId);
        socket.emit("answer", { roomCode: code, answer, participantId, senderId: user._id });
      } catch (err) {
        console.error("Error handling offer:", err);
      }
    });

    socket.on("answer", async ({ answer, participantId }) => {
      try {
        console.log("Received answer from", participantId);
        const pc = peerConnectionsRef.current[participantId];
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          console.log("Set remote description from answer for", participantId);
          
          // Add any pending ICE candidates
          if (iceCandidatesRef.current[participantId]) {
            for (const candidate of iceCandidatesRef.current[participantId]) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
              } catch (err) {
                console.error("Failed to add ICE candidate:", err);
              }
            }
            iceCandidatesRef.current[participantId] = [];
          }
        }
      } catch (err) {
        console.error("Error handling answer:", err);
      }
    });

    socket.on("ice-candidate", async ({ candidate, participantId }) => {
      try {
        const pc = peerConnectionsRef.current[participantId];
        
        if (pc && pc.remoteDescription) {
          // Remote description is set, add the candidate
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
          console.log("Added ICE candidate for", participantId);
        } else {
          // Queue the candidate until remote description is set
          if (!iceCandidatesRef.current[participantId]) {
            iceCandidatesRef.current[participantId] = [];
          }
          iceCandidatesRef.current[participantId].push(candidate);
          console.log("Queued ICE candidate for", participantId);
        }
      } catch (err) {
        console.error("Error handling ICE candidate:", err);
      }
    });

    return () => {
      socket.emit("leave_room", { roomCode: code, user });
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
    };
  }, [code, user]);

  return {
    localStream,
    remoteStreams,
    startLocalStream,
    stopLocalStream,
    createPeerConnection,
    closePeerConnection,
    toggleAudio,
    toggleVideo,
    audioEnabled,
    videoEnabled,
    peerConnectionsRef,
  };
};
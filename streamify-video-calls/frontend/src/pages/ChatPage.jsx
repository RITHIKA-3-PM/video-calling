import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import useAuthUser from "../hooks/useAuthUser";
import { useQuery } from "@tanstack/react-query";
import { getStreamToken } from "../lib/api";

import {
  Channel,
  ChannelHeader,
  Chat,
  MessageInput,
  MessageList,
  Thread,
  Window,
} from "stream-chat-react";
import { StreamChat } from "stream-chat";
import toast from "react-hot-toast";

import ChatLoader from "../components/ChatLoader";
import CallButton from "../components/CallButton";

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

/**
 * Keep only characters allowed by Stream for ids:
 * letters, numbers, underscore (_), exclamation (!), hyphen (-)
 */
function sanitizeStreamId(raw) {
  if (raw === undefined || raw === null) return "";
  return String(raw).replace(/[^A-Za-z0-9_!\-]/g, "");
}

const ChatPage = () => {
  const { id: targetUserIdParam } = useParams(); // route param (string or undefined)

  const [chatClient, setChatClient] = useState(null);
  const [channel, setChannel] = useState(null);
  const [loading, setLoading] = useState(true);

  const { authUser } = useAuthUser();

  const { data: tokenData } = useQuery({
    queryKey: ["streamToken"],
    queryFn: getStreamToken,
    enabled: !!authUser, // run only when authUser is available
  });

  useEffect(() => {
    let mounted = true;
    let clientInstance = null;

    const initChat = async () => {
      // don't proceed until we have a token and auth user
      if (!tokenData?.token || !authUser) return;

      // Make sure we have a target user id (from route). If missing, show an error.
      if (!targetUserIdParam) {
        toast.error("No chat target specified (missing route id).");
        setLoading(false);
        return;
      }

      try {
        console.log("Initializing stream chat client...");

        // create client instance
        clientInstance = StreamChat.getInstance(STREAM_API_KEY);

        // connect the current user with token from backend
        await clientInstance.connectUser(
          {
            id: String(authUser._id),
            name: authUser.fullName,
            image: authUser.profilePic,
          },
          tokenData.token
        );

        // sanitize both ids so we don't accidentally include illegal chars like < or >
        const myIdSanitized = sanitizeStreamId(authUser._id);
        const otherIdSanitized = sanitizeStreamId(targetUserIdParam);

        if (!myIdSanitized || !otherIdSanitized) {
          // If either sanitized id is empty, refuse to create channel to avoid Stream errors
          console.error("Sanitized user id is empty", { myIdSanitized, otherIdSanitized });
          toast.error("Invalid user id(s) for chat. Cannot create channel.");
          setLoading(false);
          return;
        }

        // Build deterministic channel id for 1:1 chats (sorted join) — only allowed chars now
        const channelId = [myIdSanitized, otherIdSanitized].sort().join("-");

        console.log("Using channelId:", channelId);

        // create/get channel — members is also provided so Stream can manage membership
        const currChannel = clientInstance.channel("messaging", channelId, {
          members: [myIdSanitized, otherIdSanitized],
        });

        // watch the channel (creates or fetches existing)
        await currChannel.watch();

        if (!mounted) {
          // If the component unmounted during async work, clean up and exit
          await currChannel.stopWatching?.();
          await clientInstance.disconnectUser?.();
          return;
        }

        setChatClient(clientInstance);
        setChannel(currChannel);
        setLoading(false);
      } catch (error) {
        console.error("Error initializing chat:", error);
        toast.error("Could not connect to chat. Please try again.");
        // ensure loading state is cleared even on error
        setLoading(false);

        // If a partial client was created, try to clean up
        try {
          if (clientInstance) await clientInstance.disconnectUser();
        } catch (e) {
          console.warn("Error during client cleanup:", e);
        }
      }
    };

    initChat();

    // cleanup on unmount
    return () => {
      mounted = false;
      (async () => {
        try {
          if (channel) {
            await channel.stopWatching?.();
          }
          if (chatClient) {
            await chatClient.disconnectUser?.();
          }
        } catch (e) {
          // ignore cleanup errors
        }
      })();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenData, authUser, targetUserIdParam]); // dependencies

  const handleVideoCall = () => {
    if (channel) {
      // channel.id is sanitized and safe now
      const callUrl = `${window.location.origin}/call/${channel.id}`;

      channel.sendMessage({
        text: `I've started a video call. Join me here: ${callUrl}`,
      });

      toast.success("Video call link sent successfully!");
    } else {
      toast.error("Channel not ready for call.");
    }
  };

  if (loading || !chatClient || !channel) return <ChatLoader />;

  return (
    <div className="h-[93vh]">
      <Chat client={chatClient}>
        <Channel channel={channel}>
          <div className="w-full relative">
            <CallButton handleVideoCall={handleVideoCall} />
            <Window>
              <ChannelHeader />
              <MessageList />
              <MessageInput focus />
            </Window>
          </div>
          <Thread />
        </Channel>
      </Chat>
    </div>
  );
};
export default ChatPage;

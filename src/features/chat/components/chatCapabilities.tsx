import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useVideoPlayer, VideoView } from "expo-video";
import React from "react";
import { StyleSheet, View } from "react-native";

import { MarkdownText } from "@/shared/ui/MarkdownText";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

import type { Capabilities, NativeRequest } from "../generative-ui/context";
import type { UiNode, UiValue } from "../generative-ui/types";
import { num, str, urlOf } from "../generative-ui/utils";

function ChatVideoPlayer({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  return (
    <View style={styles.videoBox}>
      <VideoView
        player={player}
        style={styles.video}
        nativeControls
        contentFit="contain"
      />
    </View>
  );
}

async function pickNativeFile({
  kind,
  node,
}: NativeRequest): Promise<UiValue | undefined> {
  const maxBytes = num(node.props.maxSizeBytes, 0);

  if (kind === "image") {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new Error("Ứng dụng chưa được cấp quyền truy cập thư viện ảnh.");
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) {
      return undefined;
    }
    const asset = result.assets[0];
    if (maxBytes > 0 && asset.fileSize && asset.fileSize > maxBytes) {
      throw new Error("Dung lượng ảnh vượt quá giới hạn cho phép.");
    }
    return {
      fileName: asset.fileName ?? `image_${Date.now()}.jpg`,
      mimeType: asset.mimeType ?? "image/jpeg",
      size: asset.fileSize ?? null,
      localUri: asset.uri,
      uploaded: false,
    };
  }

  const accept = Array.isArray(node.props.accept)
    ? node.props.accept.map((item) => str(item)).filter(Boolean)
    : undefined;

  const result = await DocumentPicker.getDocumentAsync({
    type: accept?.length ? accept : "*/*",
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets[0]) {
    return undefined;
  }

  const asset = result.assets[0];
  if (maxBytes > 0 && asset.size && asset.size > maxBytes) {
    throw new Error("Dung lượng tệp vượt quá giới hạn cho phép.");
  }

  return {
    fileName: asset.name,
    mimeType: asset.mimeType ?? "application/octet-stream",
    size: asset.size ?? null,
    localUri: asset.uri,
    uploaded: false,
  };
}

export function createChatUiCapabilities(): Capabilities {
  return {
    renderMarkdown: (text: string) => (
      <MarkdownText baseColor={Colors.light.text}>{text}</MarkdownText>
    ),
    pickFile: pickNativeFile,
    renderVideo: (node: UiNode) => {
      const uri = urlOf(
        node.props.src ?? node.props.url ?? node.props.link,
      );
      if (!uri) {
        return (
          <ThemedText type="caption" style={styles.fallbackText}>
            Không có đường dẫn video hợp lệ.
          </ThemedText>
        );
      }
      return <ChatVideoPlayer uri={uri} />;
    },
  };
}

const styles = StyleSheet.create({
  videoBox: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radii.md,
    overflow: "hidden",
    backgroundColor: "#000000",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  fallbackText: {
    color: Colors.light.textSecondary,
  },
});

import { requestFormData } from "@/services/api-client";

type MediaUploadResponse =
  | {
      id?: string;
      url?: string;
      imageUrl?: string;
      fileUrl?: string;
      alt?: string;
    }
  | {
      data?: {
        url?: string;
        imageUrl?: string;
        fileUrl?: string;
      };
    };

const uploadedUrl = (response: MediaUploadResponse) => {
  if ("url" in response && response.url) {
    return response.url;
  }

  if ("imageUrl" in response && response.imageUrl) {
    return response.imageUrl;
  }

  if ("fileUrl" in response && response.fileUrl) {
    return response.fileUrl;
  }

  if ("data" in response) {
    return response.data?.url ?? response.data?.imageUrl ?? response.data?.fileUrl;
  }

  return undefined;
};

export const mediaService = {
  async uploadImage(file: Blob, alt?: string): Promise<string> {
    const formData = new FormData();
    formData.append("file", file, file instanceof File ? file.name : "image.jpg");

    if (alt) {
      formData.append("alt", alt);
    }

    const response = await requestFormData<MediaUploadResponse>({
      method: "POST",
      path: "/media/images",
      formData,
    });
    const url = uploadedUrl(response);

    if (!url) {
      throw new Error("Image upload did not return a URL.");
    }

    return url;
  },
};

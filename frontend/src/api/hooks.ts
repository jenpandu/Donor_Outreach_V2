import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listCampaigns, getReviewQueue, submitInbound, approveMessage, rejectMessage } from "./client";
import type { ApproveRequest, InboundMessageCreate } from "./types";

export function useCampaigns() {
  return useQuery({ queryKey: ["campaigns"], queryFn: listCampaigns });
}

export function useReject(campaignId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: number) => rejectMessage(messageId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["review-queue", campaignId] }),
  });
}

export function useReviewQueue(campaignId: number) {
  return useQuery({
    queryKey: ["review-queue", campaignId],
    queryFn: () => getReviewQueue(campaignId),
  });
}


export function useSubmitInbound(campaignId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: InboundMessageCreate) => submitInbound(campaignId, body),
    // Use the saved message's campaign: staff may have switched campaigns while the agent ran.
    onSuccess: (message) =>
      queryClient.invalidateQueries({ queryKey: ["review-queue", message.campaign_id] }),
  });
}

export function useApprove(campaignId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, body }: { messageId: number; body?: ApproveRequest }) =>
      approveMessage(messageId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["review-queue", campaignId] }),
  });
}
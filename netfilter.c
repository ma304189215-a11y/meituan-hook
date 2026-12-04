/* netfilter.c - Netfilter hook helpers */
#include <linux/module.h>
#include <linux/netfilter.h>
#include <linux/netfilter_ipv4.h>

int extract_tcp_payload(struct sk_buff *skb, char *buf, int maxlen) {
    struct iphdr *iph;
    struct tcphdr *tcph;
    int header_len, payload_len;

    if (!skb) return -1;

    iph = ip_hdr(skb);
    if (!iph || iph->protocol != IPPROTO_TCP) return -1;

    tcph = tcp_hdr(skb);
    if (!tcph) return -1;

    header_len = iph->ihl * 4 + tcph->doff * 4;
    payload_len = skb->len - header_len;

    if (payload_len <= 0 || payload_len > maxlen) return -1;

    if (skb_copy_bits(skb, header_len, buf, payload_len) != 0) return -1;

    return payload_len;
}
EXPORT_SYMBOL(extract_tcp_payload);

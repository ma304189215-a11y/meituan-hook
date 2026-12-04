#include <linux/module.h>
#include <linux/kernel.h>
#include <linux/init.h>
#include <linux/netfilter.h>
#include <linux/netfilter_ipv4.h>
#include <linux/skbuff.h>
#include <linux/ip.h>
#include <linux/tcp.h>
#include <linux/string.h>
#include <linux/slab.h>
#include <net/sock.h>

static struct nf_hook_ops nfho_meituan;

static const char *meituan_domains[] = {
    "dispatch.meituan.com",
    "api.meituan.com",
    "msn.meituan.com",
    "wreport.meituan.com",
    "h5.waimai.meituan.com",
    NULL
};

static int is_meituan_packet(struct sk_buff *skb) {
    struct iphdr *iph;
    struct tcphdr *tcph;
    char *payload;
    int i;

    if (!skb) return 0;

    iph = ip_hdr(skb);
    if (!iph || iph->protocol != IPPROTO_TCP) return 0;

    tcph = tcp_hdr(skb);
    if (!tcph) return 0;

    if (ntohs(tcph->dest) != 443 && ntohs(tcph->dest) != 80) return 0;

    payload = (char *)tcph + (tcph->doff * 4);
    if (!payload) return 0;

    for (i = 0; meituan_domains[i]; i++) {
        if (strstr(payload, meituan_domains[i])) {
            return 1;
        }
    }

    return 0;
}

static unsigned int meituan_hook(void *priv, struct sk_buff *skb,
                                 const struct nf_hook_state *state) {
    if (!skb) return NF_ACCEPT;

    if (is_meituan_packet(skb)) {
        struct iphdr *iph = ip_hdr(skb);
        struct tcphdr *tcph = tcp_hdr(skb);
        char payload[512];
        int payload_len = 0;

        if (skb->len > (iph->ihl * 4 + tcph->doff * 4)) {
            payload_len = min(skb->len - (iph->ihl * 4 + tcph->doff * 4), 512);
            if (skb_copy_bits(skb, iph->ihl * 4 + tcph->doff * 4, payload, payload_len) == 0) {
                payload[payload_len] = '\0';
                printk(KERN_INFO "MT_HOOK: Meituan packet from %pI4:%d len=%d\n",
                       &iph->saddr, ntohs(tcph->source), payload_len);
            }
        }
    }

    return NF_ACCEPT;
}

static int __init meituan_init(void) {
    nfho_meituan.hook = meituan_hook;
    nfho_meituan.hooknum = NF_INET_PRE_ROUTING;
    nfho_meituan.pf = NFPROTO_IPV4;
    nfho_meituan.priority = NF_IP_PRI_FIRST;

    nf_register_net_hook(&init_net, &nfho_meituan);
    printk(KERN_INFO "MT_HOOK: Meituan kernel module loaded\n");
    return 0;
}

static void __exit meituan_exit(void) {
    nf_unregister_net_hook(&init_net, &nfho_meituan);
    printk(KERN_INFO "MT_HOOK: Meituan kernel module unloaded\n");
}

module_init(meituan_init);
module_exit(meituan_exit);

MODULE_LICENSE("GPL");
MODULE_AUTHOR("ling");
MODULE_DESCRIPTION("Meituan dispatch traffic interceptor (read-only)");

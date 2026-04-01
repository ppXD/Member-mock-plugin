import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

const mockMembers = [
  {
    memberId: "M1001",
    name: "张三",
    email: "zhangsan@example.com",
    phone: "13800000001",
    tier: "Gold",
    points: 1280,
    status: "active",
    joinedAt: "2025-08-12",
    lastActiveAt: "2026-03-28T10:15:00Z"
  },
  {
    memberId: "M1002",
    name: "李四",
    email: "lisi@example.com",
    phone: "13800000002",
    tier: "Silver",
    points: 560,
    status: "active",
    joinedAt: "2025-11-03",
    lastActiveAt: "2026-03-30T08:20:00Z"
  }
];

const mockOrders = {
  M1001: [
    {
      orderId: "O9001",
      date: "2026-03-02",
      amount: 299,
      status: "paid"
    },
    {
      orderId: "O9002",
      date: "2026-03-18",
      amount: 599,
      status: "paid"
    },
    {
      orderId: "O9003",
      date: "2026-03-27",
      amount: 129,
      status: "paid"
    }
  ],
  M1002: [
    {
      orderId: "O9101",
      date: "2026-03-11",
      amount: 99,
      status: "paid"
    }
  ]
};

function findMember({ memberId, email, phone, name }) {
  return mockMembers.find((m) => {
    if (memberId && m.memberId === memberId) return true;
    if (email && m.email === email) return true;
    if (phone && m.phone === phone) return true;
    if (name && m.name === name) return true;
    return false;
  });
}

function calcRetentionMock(startDate, endDate, segment) {
  return {
    metric: "retention_rate",
    range: { startDate, endDate },
    segment: segment || "all",
    series: [
      { label: "Week 1", value: 0.68 },
      { label: "Week 2", value: 0.61 },
      { label: "Week 3", value: 0.58 },
      { label: "Week 4", value: 0.63 }
    ],
    summary: {
      headline: "留存率在第 3 周触底后回升。",
      bestPoint: "Week 1",
      worstPoint: "Week 3",
      recommendation: "建议对第 2 周后沉默用户做积分激活活动。"
    }
  };
}

export default definePluginEntry({
  id: "member-mock",

  setup(api) {
    api.registerTool({
      name: "member_find",
      description: "根据 memberId、邮箱、手机号或姓名查找会员",
      inputSchema: {
        type: "object",
        properties: {
          memberId: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          name: { type: "string" }
        },
        additionalProperties: false
      },
      handler: async (input) => {
        const member = findMember(input || {});
        if (!member) {
          return {
            found: false,
            message: "未找到会员"
          };
        }
        return {
          found: true,
          member
        };
      }
    });

    api.registerTool({
      name: "member_get_profile",
      description: "获取会员档案",
      inputSchema: {
        type: "object",
        properties: {
          memberId: { type: "string" }
        },
        required: ["memberId"],
        additionalProperties: false
      },
      handler: async ({ memberId }) => {
        const member = findMember({ memberId });
        if (!member) {
          return { success: false, error: "会员不存在" };
        }
        return { success: true, profile: member };
      }
    });

    api.registerTool({
      name: "member_get_orders",
      description: "获取会员订单列表",
      inputSchema: {
        type: "object",
        properties: {
          memberId: { type: "string" },
          limit: { type: "number" }
        },
        required: ["memberId"],
        additionalProperties: false
      },
      handler: async ({ memberId, limit = 10 }) => {
        const orders = mockOrders[memberId] || [];
        const totalAmount = orders.reduce((sum, o) => sum + o.amount, 0);
        return {
          success: true,
          memberId,
          totalOrders: orders.length,
          totalAmount,
          orders: orders.slice(0, limit)
        };
      }
    });

    api.registerTool({
      name: "member_adjust_points",
      description: "调整会员积分",
      inputSchema: {
        type: "object",
        properties: {
          memberId: { type: "string" },
          delta: { type: "number" },
          reason: { type: "string" }
        },
        required: ["memberId", "delta", "reason"],
        additionalProperties: false
      },
      handler: async ({ memberId, delta, reason }) => {
        const member = findMember({ memberId });
        if (!member) {
          return { success: false, error: "会员不存在" };
        }

        member.points += delta;

        return {
          success: true,
          auditId: `AUD-${Date.now()}`,
          memberId,
          delta,
          reason,
          newPoints: member.points,
          message: "积分调整成功"
        };
      }
    });

    api.registerTool({
      name: "member_report_retention",
      description: "生成会员留存 mock 报表",
      inputSchema: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          segment: { type: "string" }
        },
        required: ["startDate", "endDate"],
        additionalProperties: false
      },
      handler: async ({ startDate, endDate, segment }) => {
        return {
          success: true,
          report: calcRetentionMock(startDate, endDate, segment)
        };
      }
    });
  }
});

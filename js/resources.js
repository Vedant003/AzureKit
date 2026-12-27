// Resource seeds. Fields in angle brackets require project-specific values.
function extendTypes(types) {
  const net = "Microsoft.Network/",
    web = "Microsoft.Web/",
    id = { type: "SystemAssigned" },
    sub = "<subnet-resource-id>",
    publicIp = "<public-ip-resource-id>";
  function seed(label, type, version, name, props, extra = {}) {
    types[label] = [
      type,
      version,
      name,
      { "Properties JSON": JSON.stringify(props, null, 2) },
      (v) => ({ ...extra, properties: JSON.parse(v["Properties JSON"]) }),
    ];
  }
  const sku = (name) => ({ sku: { name } });
  seed(
    "Web app",
    web + "sites",
    "2023-12-01",
    "app-azurekit",
    {
      serverFarmId: "<plan-resource-id>",
      httpsOnly: true,
      siteConfig: { linuxFxVersion: "NODE|22-lts" },
    },
    { kind: "app,linux" },
  );
  seed(
    "Azure Functions",
    web + "sites",
    "2023-12-01",
    "func-azurekit",
    {
      serverFarmId: "<plan-resource-id>",
      httpsOnly: true,
      siteConfig: {
        linuxFxVersion: "NODE|22",
        appSettings: [
          { name: "FUNCTIONS_EXTENSION_VERSION", value: "~4" },
          { name: "FUNCTIONS_WORKER_RUNTIME", value: "node" },
          {
            name: "AzureWebJobsStorage__accountName",
            value: "<storage-account-name>",
          },
        ],
      },
    },
    { kind: "functionapp,linux", identity: id },
  );
  seed(
    "AKS",
    "Microsoft.ContainerService/managedClusters",
    "2024-10-01",
    "aks-azurekit",
    {
      dnsPrefix: "azurekit",
      agentPoolProfiles: [
        {
          name: "system",
          count: 2,
          vmSize: "Standard_D4s_v5",
          mode: "System",
          osType: "Linux",
          type: "VirtualMachineScaleSets",
        },
      ],
      enableRBAC: true,
    },
    { identity: id },
  );
  seed("SQL server", "Microsoft.Sql/servers", "2023-08-01", "sql-azurekit", {
    version: "12.0",
    publicNetworkAccess: "Disabled",
    administrators: {
      administratorType: "ActiveDirectory",
      principalType: "Group",
      login: "<admin-group>",
      sid: "<object-id>",
      tenantId: "[subscription().tenantId]",
      azureADOnlyAuthentication: true,
    },
  });
  seed(
    "SQL Database",
    "Microsoft.Sql/servers/databases",
    "2023-08-01",
    "sql-azurekit/app",
    {},
    sku("Basic"),
  );
  seed(
    "Container Apps environment",
    "Microsoft.App/managedEnvironments",
    "2024-03-01",
    "env-azurekit",
    {},
  );
  seed(
    "Container App",
    "Microsoft.App/containerApps",
    "2024-03-01",
    "ca-azurekit",
    {
      managedEnvironmentId: "<environment-resource-id>",
      configuration: { ingress: { external: false, targetPort: 80 } },
      template: {
        containers: [
          {
            name: "web",
            image:
              "mcr.microsoft.com/azuredocs/containerapps-helloworld:latest",
            resources: { cpu: 0.5, memory: "1Gi" },
          },
        ],
      },
    },
  );
  seed(
    "Network interface",
    net + "networkInterfaces",
    "2023-11-01",
    "nic-app",
    {
      ipConfigurations: [
        {
          name: "primary",
          properties: {
            subnet: { id: sub },
            privateIPAllocationMethod: "Dynamic",
          },
        },
      ],
    },
  );
  seed("Private Endpoint", net + "privateEndpoints", "2023-11-01", "pe-blob", {
    subnet: { id: sub },
    privateLinkServiceConnections: [
      {
        name: "blob",
        properties: {
          privateLinkServiceId: "<storage-resource-id>",
          groupIds: ["blob"],
        },
      },
    ],
  });
  const frontend = {
    name: "frontend",
    properties: { publicIPAddress: { id: publicIp } },
  };
  seed(
    "Load Balancer",
    net + "loadBalancers",
    "2023-11-01",
    "lb-app",
    {
      frontendIPConfigurations: [frontend],
      backendAddressPools: [{ name: "pool" }],
    },
    sku("Standard"),
  );
  const gatewayRef = (part, name) => ({
    id:
      "[resourceId('Microsoft.Network/applicationGateways/" +
      part +
      "',parameters('gatewayName'),'" +
      name +
      "')]",
  });
  seed(
    "Application Gateway",
    net + "applicationGateways",
    "2023-11-01",
    "agw-app",
    {
      sku: { name: "Standard_v2", tier: "Standard_v2", capacity: 1 },
      gatewayIPConfigurations: [
        { name: "gateway", properties: { subnet: { id: sub } } },
      ],
      frontendIPConfigurations: [frontend],
      frontendPorts: [{ name: "http", properties: { port: 80 } }],
      backendAddressPools: [
        {
          name: "pool",
          properties: { backendAddresses: [{ fqdn: "<backend-host>" }] },
        },
      ],
      backendHttpSettingsCollection: [
        {
          name: "settings",
          properties: {
            port: 80,
            protocol: "Http",
            cookieBasedAffinity: "Disabled",
          },
        },
      ],
      httpListeners: [
        {
          name: "listener",
          properties: {
            frontendIPConfiguration: gatewayRef(
              "frontendIPConfigurations",
              "frontend",
            ),
            frontendPort: gatewayRef("frontendPorts", "http"),
            protocol: "Http",
          },
        },
      ],
      requestRoutingRules: [
        {
          name: "route",
          properties: {
            priority: 100,
            ruleType: "Basic",
            httpListener: gatewayRef("httpListeners", "listener"),
            backendAddressPool: gatewayRef("backendAddressPools", "pool"),
            backendHttpSettings: gatewayRef(
              "backendHttpSettingsCollection",
              "settings",
            ),
          },
        },
      ],
    },
  );
  const configs = [
    {
      name: "primary",
      properties: { subnet: { id: sub }, publicIPAddress: { id: publicIp } },
    },
  ];
  seed("Azure Firewall", net + "azureFirewalls", "2023-11-01", "fw-app", {
    sku: { name: "AZFW_VNet", tier: "Standard" },
    ipConfigurations: configs,
  });
  seed(
    "Bastion",
    net + "bastionHosts",
    "2023-11-01",
    "bas-app",
    { ipConfigurations: configs },
    sku("Basic"),
  );
  seed(
    "API Management",
    "Microsoft.ApiManagement/service",
    "2022-08-01",
    "apim-azurekit",
    { publisherName: "<organization>", publisherEmail: "<email>" },
    { sku: { name: "Developer", capacity: 1 } },
  );
  seed(
    "Application Insights",
    "Microsoft.Insights/components",
    "2020-02-02",
    "appi-app",
    { Application_Type: "web", WorkspaceResourceId: "<workspace-resource-id>" },
    { kind: "web" },
  );
  seed(
    "Azure Backup vault",
    "Microsoft.RecoveryServices/vaults",
    "2023-04-01",
    "rsv-app",
    {},
    { sku: { name: "Standard", tier: "Standard" } },
  );
  seed(
    "Static Web App",
    web + "staticSites",
    "2023-12-01",
    "swa-app",
    {},
    { sku: { name: "Free", tier: "Free" } },
  );
}

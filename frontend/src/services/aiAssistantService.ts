import { Aircraft, AiPrediction, FleetAlert, MaintenanceTask, SensorRecord } from '../types/fleet';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  relatedTailNumber?: string;
  riskBadge?: 'Healthy' | 'Warning' | 'Critical';
}

export interface IAiAssistantService {
  generateResponse(
    userPrompt: string,
    context: {
      fleet: Aircraft[];
      predictions: AiPrediction[];
      alerts: FleetAlert[];
      tasks: MaintenanceTask[];
      sensors: SensorRecord[];
    }
  ): Promise<ChatMessage>;
}

export class MockAiAssistantService implements IAiAssistantService {
  public async generateResponse(
    userPrompt: string,
    context: {
      fleet: Aircraft[];
      predictions: AiPrediction[];
      alerts: FleetAlert[];
      tasks: MaintenanceTask[];
      sensors: SensorRecord[];
    }
  ): Promise<ChatMessage> {
    // Simulate natural AI thinking delay (800ms - 1400ms)
    await new Promise((resolve) => setTimeout(resolve, 900));

    const query = userPrompt.toLowerCase().trim();
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const id = `msg-${Date.now()}`;

    // 1. Check if asking about specific tail number (e.g. ET-ATY, ET-ANN, ET-1005, ET-AVC)
    const tailMatch = context.fleet.find(
      (a) =>
        query.includes(a.tailNumber.toLowerCase()) ||
        (a.name && query.includes(a.name.toLowerCase())) ||
        query.includes(a.id.toLowerCase())
    );

    if (tailMatch) {
      return this.buildAircraftDetailResponse(id, timestamp, tailMatch, context);
    }

    // 2. Critical / High Risk Aircraft
    if (query.includes('critical') || query.includes('high risk') || query.includes('grounded')) {
      return this.buildCriticalFleetResponse(id, timestamp, context.fleet);
    }

    // 3. Low Health Scores
    if (query.includes('low health') || query.includes('unhealthy') || query.includes('worst health')) {
      const sortedByHealth = [...context.fleet].sort((a, b) => a.healthScore - b.healthScore).slice(0, 4);
      const listText = sortedByHealth
        .map((a) => `• **${a.tailNumber}** (${a.model}): Health Score **${a.healthScore}%** [Status: **${a.riskLevel}**]`)
        .join('\n');

      return {
        id,
        sender: 'ai',
        timestamp,
        text: `### 📉 Ethiopian Aircraft with Lowest Health Scores\n\nHere are the bottom-performing aircraft in the Ethiopian fleet requiring MRO attention:\n\n${listText}\n\n**Recommendation:** Schedule comprehensive diagnostic scans at Addis Ababa Bole MRO Hangar 1.`
      };
    }

    // 4. Component Failure / Most Likely to Fail
    if (query.includes('component') || query.includes('fail') || query.includes('most likely')) {
      const topPred = context.predictions.sort((a, b) => b.failureProbability - a.failureProbability)[0];
      if (topPred) {
        return {
          id,
          sender: 'ai',
          relatedTailNumber: topPred.tailNumber,
          riskBadge: topPred.riskLevel,
          timestamp,
          text: `### ⚠️ Highest Failure Risk Component\n\nThe component with the highest probability of failure across the fleet is:\n\n• **Aircraft:** ${topPred.tailNumber} (${topPred.model})\n• **Subsystem:** **${topPred.component}**\n• **Failure Probability:** **${topPred.failureProbability}%**\n• **Estimated RUL:** **${topPred.remainingUsefulLife} flight hours**\n\n**Action Plan:** ${topPred.recommendedAction}`
        };
      }
    }

    // 5. Vibration / Engine Anomaly
    if (query.includes('vibration') || query.includes('engine')) {
      const engineAlerts = context.alerts.filter((a) => a.component === 'Engine' || a.title.toLowerCase().includes('vibration') || a.title.toLowerCase().includes('thermal'));
      const text = engineAlerts.length > 0
        ? engineAlerts.map(a => `• **${a.tailNumber}**: ${a.title} (${a.timestamp})`).join('\n')
        : 'All engine spools (N1/N2 harmonics) and vibration sensors are currently operating within nominal limits (IPS < 0.45).';

      return {
        id,
        sender: 'ai',
        timestamp,
        text: `### ✈️ Engine & Vibration Telemetry Scan\n\n${text}\n\n**Rolls-Royce Trent XWB & GE90 Diagnostic:** Vibration frequency spectra monitored across 50 active Ethiopian airframes.`
      };
    }

    // 6. Active Alerts Summary
    if (query.includes('alert') || query.includes('summarize today') || query.includes('notification')) {
      const unack = context.alerts.filter((a) => !a.acknowledged);
      const summaryList = unack
        .slice(0, 4)
        .map((a) => `• [**${a.severity}**] **${a.tailNumber}** (${a.component}): ${a.title}`)
        .join('\n');

      return {
        id,
        sender: 'ai',
        timestamp,
        text: `### 🔔 Flight Operations Alerts Summary\n\nThere are **${unack.length} unacknowledged alerts** active in the Ethiopian MRO log:\n\n${summaryList}\n\n*Click on any alert in the timeline to trigger automated work order scheduling.*`
      };
    }

    // 7. Maintenance Tasks / Work Orders
    if (query.includes('maintenance') || query.includes('work order') || query.includes('hangar')) {
      const upcoming = context.tasks.filter((t) => t.status === 'Upcoming' || t.status === 'In Progress').slice(0, 4);
      const taskList = upcoming
        .map((t) => `• **${t.taskCode}** (${t.tailNumber}): ${t.taskDescription} [Cost: **$${t.estimatedCost.toLocaleString()}**]`)
        .join('\n');

      return {
        id,
        sender: 'ai',
        timestamp,
        text: `### 🔧 Active MRO Work Orders (Addis Ababa Hub)\n\nCurrently scheduled maintenance tasks:\n\n${taskList}\n\n**Hangar Allocation:** Addis MRO Hangars 1-4 operating at optimal capacity.`
      };
    }

    // 8. Fleet Statistics
    if (query.includes('fleet') || query.includes('statistic') || query.includes('overview') || query.includes('summary')) {
      const healthy = context.fleet.filter((a) => a.riskLevel === 'Healthy').length;
      const warning = context.fleet.filter((a) => a.riskLevel === 'Warning').length;
      const critical = context.fleet.filter((a) => a.riskLevel === 'Critical').length;

      return {
        id,
        sender: 'ai',
        timestamp,
        text: `### 📊 Ethiopian Airlines Fleet Overview\n\n• **Total Aircraft Tracked:** **${context.fleet.length}**\n• **Healthy:** **${healthy}** (Nominal Telemetry)\n• **Warning:** **${warning}** (Degraded Sensors)\n• **Critical:** **${critical}** (Requires Inspection)\n• **Fleet Availability:** **95.2%**\n• **Prediction Model Accuracy:** **98.7%**`
      };
    }

    // Default Fallback Intelligent Guide
    return {
      id,
      sender: 'ai',
      timestamp,
      text: `Hello! I am **AeroCopilot AI**, your Ethiopian Airlines MRO Operations Assistant.\n\nI can analyze real-time telemetry, failure probability models, and maintenance schedules for the Ethiopian fleet.\n\nTry asking me:\n• *"Why is Aircraft ET-ATY at high risk?"*\n• *"Show critical aircraft."*\n• *"Which component is most likely to fail?"*\n• *"Summarize today's active alerts."*`
    };
  }

  private buildAircraftDetailResponse(
    id: string,
    timestamp: string,
    aircraft: Aircraft,
    context: { predictions: AiPrediction[]; alerts: FleetAlert[]; tasks: MaintenanceTask[] }
  ): ChatMessage {
    const pred = context.predictions.find((p) => p.aircraftId === aircraft.id || p.tailNumber === aircraft.tailNumber);

    const isHigh = aircraft.riskLevel === 'Critical' || aircraft.riskLevel === 'Warning';

    const bullets = pred
      ? pred.explainableFeatures
          .slice(0, 3)
          .map((f) => `• **${f.name}**: ${f.description} (*${f.impactValue}*)`)
          .join('\n')
      : `• **Telemetry Envelope**: Health Index score at ${aircraft.healthScore}%\n• **Flight Cycles**: ${aircraft.totalCycles} landings logged\n• **Subsystems**: All transducers responding to ground control.`;

    const recommendation = pred
      ? pred.recommendedAction
      : 'Maintain standard 150-hour inspection interval at Addis Ababa Bole Hub.';

    const text = `### ✈️ Aircraft Diagnosis: ${aircraft.tailNumber} ${aircraft.name ? `"${aircraft.name}"` : ''} (${aircraft.model})

**Status:** ${aircraft.riskLevel.toUpperCase()} (Health Score: **${aircraft.healthScore}%**)

**Risk Attribution Analysis:**
${bullets}

**AI Recommendation:**
• ${recommendation}
• Inspect ${aircraft.subsystems[0]?.name || 'Engine'} calibration parameters.

**Estimated Remaining Useful Life (RUL):**
**${aircraft.remainingFlightHours} flight hours**

**Model Confidence Score:**
**${pred ? pred.confidenceScore : 96.4}%**`;

    return {
      id,
      sender: 'ai',
      timestamp,
      relatedTailNumber: aircraft.tailNumber,
      riskBadge: aircraft.riskLevel,
      text
    };
  }

  private buildCriticalFleetResponse(id: string, timestamp: string, fleet: Aircraft[]): ChatMessage {
    const criticalList = fleet.filter((a) => a.riskLevel === 'Critical');
    if (criticalList.length === 0) {
      return {
        id,
        sender: 'ai',
        timestamp,
        text: `### ✅ Critical Fleet Status\n\nNo aircraft in the Ethiopian fleet are currently flagged with **Critical** failure risk. All active airframes are operating within normal safety margins.`
      };
    }

    const formattedList = criticalList
      .map((a) => `• **${a.tailNumber}** (${a.model} — *${a.name || 'Ethiopian'}*): Health Score **${a.healthScore}%** | RUL: **${a.remainingFlightHours} hrs** | Hub: **${a.currentLocation.airport}**`)
      .join('\n');

    return {
      id,
      sender: 'ai',
      timestamp,
      riskBadge: 'Critical',
      text: `### 🚨 Critical Risk Ethiopian Aircraft (${criticalList.length} Units)

The following aircraft have exceeded telemetry thresholds and require priority MRO inspection:

${formattedList}

**Recommended Action:**
Dispatch mobile avionics & propulsion ground crews at Addis Ababa Bole MRO Hangar 1.`
    };
  }
}

# **A-Triage: Expert Panel Presentation Draft**

Suggested duration: 8–10 minutes | Audience: Technical and multidisciplinary evaluation panel

## **1. Opening — Introduce the problem**

SLIDE 1 · TITLE

**A-TRIAGE: An AI-Powered Acoustic Monitoring and Triage Platform**

"Good morning, members of the panel.

Today, I am presenting A-Triage, an AI-powered acoustic monitoring and triage platform designed to demonstrate how acoustic data can be collected at the edge, processed using machine-learning techniques, transmitted securely to a backend, and presented through a centralized monitoring dashboard.

The motivation behind this project is straightforward: acoustic signals can contain useful information, but collecting, processing, interpreting, and managing that information requires a reliable technical system.

A-Triage brings these components together into one platform."

## **2. The problem**

SLIDE 2 · PROBLEM STATEMENT

"Traditional monitoring workflows can involve disconnected processes for data acquisition, signal processing, model inference, storage, and review.

This creates several engineering challenges:

- How do we reliably acquire acoustic observations?
- How do we extract meaningful features from raw signals?
- How do we run machine-learning inference?
- How do we securely transmit observations from devices?
- How do we organize observations so that authorized personnel can review and prioritize them?

A-Triage addresses these challenges by providing an integrated technical workflow."

## **3. Proposed solution**

SLIDE 3 · SOLUTION OVERVIEW

[RAPT: AI–Powered IoT Framework for Real-Time Respiratory Disorders Monitoring and Prediction | Springer Nature Link](https://images.openai.com/static-rsc-4/xtP7iIyVM1IDEPHEiLRvi9dp-VCoQR5xbUpIlpIqZ4vQIxP2wvQbzBQE-MtgxMXukJT0ZGMs5s_quPLD1nGMxMVFzRbN6uTU2QvavevzOrkFAp6fRGKZLZeOm9GEGBDld7Y3UcmjJNLkMdUdn12rjX9vL6kPocwbs6Wrqw7KwY8?purpose=inline)

[link.springer.com](https://link.springer.com/chapter/10.1007/978-3-032-09555-8_10?utm_source=chatgpt.com)

"A-Triage is built around five main components:

1. **Acoustic data source:** Provides the incoming acoustic signal.
2. **Edge processing:** Extracts features from the signal and can run a local machine-learning model.
3. **Backend API:** Authenticates devices, validates incoming observations, and stores telemetry.
4. **Machine-learning services:** Support model inference and the recording of inference outcomes.
5. **Web dashboard:** Provides visibility into devices, observations, analytics, and the triage workflow.

The objective is not simply to build a machine-learning model. It is to build the surrounding infrastructure that makes an AI-powered monitoring system operational."

## **4. System architecture**

SLIDE 4 · TECHNICAL ARCHITECTURE

**Acoustic data source**

Microphone / acoustic recording / demonstration fixture

**Edge processing — Python**

Signal processing · MFCC extraction · Optional local inference

Authenticated HTTP telemetry

**FastAPI backend**

Device authentication · Validation · Persistence · API services

**ML inference**

Model execution and inference records

**Database**

Observations, devices and triage records

**Next.js dashboard**

Overview · Observations · Analytics · Triage · Device management

"At the edge, we process the acoustic signal and extract Mel-Frequency Cepstral Coefficients, commonly known as MFCCs.

These features provide a compact numerical representation of certain characteristics of an audio signal.

Our current pipeline produces 13 MFCC features per observation.

The edge component can also execute a local model. The backend receives the resulting telemetry through an authenticated API endpoint.

The backend separates device authentication, observation persistence, inference management, and human triage operations.

Finally, the dashboard provides a centralized interface for inspecting the information."

## **5. Demonstrate the system live**

SLIDE 5 · LIVE DEMONSTRATION

This should be the most important part of your presentation. Avoid spending too much time showing code. Demonstrate the system operating.

[bd tail: magical real-time streaming of device telemetry - bitdrift Blog](https://images.openai.com/static-rsc-4/WI-XupjIdqCx37hI-C-Jcmw9vPfi0jHbAQVHEzyuuU7qAsuhas_MEjJrQEosHeVh2p94yiS33Erliy9uDIsU03C1m-Ex4Edr-G_ItEdze9L0xVoRhZVA3FdEdnpY27Pt99WR3Cu9pKo0fASBEKs3Hp9JJ48QafJylWVefDgTo0g?purpose=inline)

**Demonstration 1 — Edge ingestion**

Run your ingestion script and show:

- Registered device ID.
- Backend connectivity.
- Acoustic feature extraction.
- Local model execution.
- Successful HTTP 201 response.

[ZOLL Medical Case Study: Device Management Optimization](https://images.openai.com/static-rsc-4/f-DEpmVqv4w4HqVjVHZcq6YKW6hyi32pZndXMa-MGsgiVB5AnKzZwfRnwgrPXkPwm3ku4Ca1sBxQLz465xpF4pwxQKDsGUvdsb3T0Uaf90yZPKwuHRiRLaPDCd5y8bjS6ZERb7UBfrEJzDFT2l7-_Ju9K9Kt9j7RbVoC2pC3kWs?purpose=inline)

**Demonstration 2 — Observation management**

Open the dashboard and show that the newly ingested observations appear in the observations interface.

[AI Healthcare Dashboard by Pickolab Studio on Dribbble](https://images.openai.com/static-rsc-4/RX2554zVSRpoVaTvZCQgfvcxcRE7JMCzbWGe-jDlGEiuioWwUGaFvYcF-S1gm7fzn1ogKJHjwG0W51xG_KbRdvyelfTH9qm2pL6xutw4wl7ToYlcApY8M3idl0tsjf0gVLdK43_Pld8gf64CbyqRaspmaSWSan7tv1jmMXaeAno?purpose=inline)

**Demonstration 3 — Analytics**

Show how the system organizes observation data and provides analytical visibility.

[mediwatch | Devpost](https://images.openai.com/static-rsc-4/IXyBiDiFhvruc_JGMN0-AH4NMDRsSZIZJrWtwgjc0QjerKABtGH74ti9vc9e_DxTiNnY0iEXsqToZwN2rgMrCW6dfXxorbxw0dMzLDxVRmo53Z-QF5CpkNIt42d-MQxAIsBr_W8QM3cdIB5jqkNm5BSiLzrLVn8wPpEiI00K5Sw?purpose=inline)

**Demonstration 4 — Human triage**

Open a triage record, transition it from pending to in review, and explain how human review is represented in the platform.

**What to say while running the ingestion script:**

"Here, I am demonstrating the edge-to-backend communication.

The device has already been registered with the backend and has its own authentication credentials.

The system generates an acoustic demonstration signal, extracts the MFCC features, and runs the local model.

It then packages the observation and transmits it to the backend using device-key authentication.

The backend has accepted the observation with HTTP 201. This confirms that the telemetry ingestion endpoint has successfully received and persisted this new observation."

**Be transparent:** Your current demonstration uses synthetic acoustic input. It proves the software pipeline, not physical microphone acquisition or clinical performance. State this before the panel asks.

## **6. Machine learning component**

SLIDE 6 · MACHINE LEARNING

"The machine-learning pipeline is implemented separately from the backend application.

This separation allows the model-development process to evolve without tightly coupling training code to the API.

Our current baseline uses a Random Forest classifier with probability calibration.

The pipeline includes:

- Acoustic feature extraction.
- Dataset preparation.
- Training and model evaluation.
- Model artifact generation.
- Model version and feature metadata.
- Local inference at the edge.
- Backend inference support.

One important design consideration is that a model output is not automatically a clinically meaningful result.

The current baseline uses synthetic training fixtures. Therefore, its output is useful for testing the engineering pipeline, but it is not evidence of clinical diagnostic accuracy."

## **7. Security and reliability**

SLIDE 7 · ENGINEERING CONSIDERATIONS

"Beyond the machine-learning component, I have considered the operational requirements of an AI-enabled monitoring platform.

The backend includes device-level authentication, request validation, and persistent observation records.

The edge client implements retry handling for transient network failures and reuses the same observation identifier when retrying a request.

This is important because unreliable network conditions should not automatically lead to duplicate observations.

The system also separates device-generated telemetry from human review operations, allowing the platform to maintain a structured workflow."

## **8. Current implementation and limitations**

SLIDE 8 · IMPLEMENTATION STATUS

Be clear about what exists today and what remains to be implemented.

| Component                              | Current position     |
| -------------------------------------- | -------------------- |
| Backend API                            | Implemented          |
| Device registration and authentication | Implemented          |
| Telemetry ingestion                    | Demonstrated         |
| MFCC extraction                        | Implemented          |
| Baseline ML pipeline                   | Implemented          |
| Local model inference                  | Demonstrated         |
| Backend inference endpoint             | Implemented          |
| Web dashboard                          | Implemented          |
| Observation and triage management      | Implemented          |
| Physical microphone integration        | Not yet demonstrated |
| Clinical validation                    | Not yet completed    |

"The current implementation demonstrates the complete software ingestion workflow using synthetic data.

The next stage is to connect and validate a real acoustic acquisition source, collect representative and properly governed data, and evaluate the model using appropriate independent datasets.

Clinical deployment would require substantially more evidence, including validation, privacy safeguards, clinical oversight, and regulatory assessment where applicable."

## **9. Future development**

SLIDE 9 · ROADMAP

"My next development priorities are:

1. **Real acoustic acquisition:** Integrate a physical microphone or supported acoustic device.
2. **Dataset development:** Build a representative, ethically sourced and properly labelled dataset.
3. **Model evaluation:** Measure performance using independent test data and appropriate metrics.
4. **Edge optimization:** Improve inference latency, memory consumption, and device compatibility.
5. **Operational monitoring:** Improve device health monitoring and telemetry observability.
6. **Clinical validation:** Work with qualified domain experts to determine whether the system can support a defined clinical use case."

## **10. Closing statement**

SLIDE 10 · CONCLUSION

"To conclude, A-Triage demonstrates an integrated approach to acoustic AI infrastructure.

It combines edge processing, machine-learning inference, authenticated device communication, backend data management, and a human triage workflow.

The key achievement is that we have moved beyond an isolated machine-learning experiment and developed a working software platform that demonstrates how acoustic observations can move through an operational system.

I recognize that the current synthetic dataset is a development and demonstration tool, not clinical evidence. The next milestone is real-world acquisition and rigorous validation.

Thank you. I welcome your questions."

## **Recommended live demonstration sequence**

Use this order to avoid losing time during the panel presentation.

| Stage | What to show                 | Evidence                      |
| ----- | ---------------------------- | ----------------------------- |
| 1     | Backend health               | HTTP 200                      |
| 2     | Registered device            | Real device ID                |
| 3     | Ingest multiple observations | HTTP 201 responses            |
| 4     | Dashboard observations       | Persisted records             |
| 5     | Open one observation         | Feature and inference details |
| 6     | Triage workflow              | Status transition             |
| 7     | Architecture explanation     | Edge-to-backend flow          |

## **Likely panel questions and expert answers**

**1. Why use MFCC features?**

"MFCCs provide a compact representation of the spectral characteristics of audio. They are widely used in audio processing and provide a practical baseline for feature-based machine learning. They are not, by themselves, sufficient to establish a clinical diagnosis."

**2. Why perform processing at the edge?**

"Edge processing can reduce the amount of raw audio that needs to be transmitted, lower communication requirements, and enable local inference when connectivity is limited. It also gives us flexibility in how we distribute computation between devices and the backend."

**3. Why use FastAPI?**

"FastAPI provides a Python-based API framework with request validation, typed interfaces, and asynchronous capabilities. It integrates naturally with the Python machine-learning ecosystem."

**4. What happens if the device loses internet connectivity?**

"The edge client implements retry handling for transient failures. A more advanced production implementation would also include durable local buffering, controlled replay, and monitoring to ensure observations are not lost during extended outages."

**5. Is the current model diagnosing a disease?**

"No. The current model is an engineering baseline trained using synthetic fixtures. It demonstrates the model integration and inference pipeline. It has not been clinically validated and must not be interpreted as a diagnostic system."

**6. How do you prevent unauthorized devices from sending observations?**

"Devices authenticate using individual device API keys. The backend identifies the device from its credentials rather than trusting a device identity supplied in the request payload."

**7. What is the difference between edge inference and backend inference?**

"Edge inference executes the model locally before sending telemetry. Backend inference executes the model using the feature vector already stored by the backend. The platform supports both paths, although they are separate operations in the current implementation."

**8. What makes this more than a machine-learning project?**

"The project addresses the complete application workflow: data acquisition, signal processing, model integration, device authentication, telemetry ingestion, persistence, analytics, and human triage. The model is one component of a larger system."

## **Final presentation advice**

Three things will make your presentation much stronger:

1. **Show a working system, not just slides.** A successful ingestion followed by the same observation appearing in the dashboard is powerful evidence.
2. **Explain the engineering decisions.** Discuss why processing is separated from the backend, why devices authenticate individually, and why human triage remains part of the workflow.
3. **Be honest about validation.** A panel with technical or clinical expertise will appreciate the distinction between a functioning AI pipeline and a clinically validated product.

The strongest message to leave the panel with is:

> **"A-Triage is not just a model that processes acoustic signals. It is an integrated platform designed to take acoustic observations from the edge into a secure, traceable and reviewable workflow."**